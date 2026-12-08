import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft as BackIcon, BedDouble, Dumbbell, Moon, Scale, Utensils } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isSuperAdminName } from "@/lib/admin";
import {
  hitungTargetNutrisi,
  normalizeAktivitasLevel,
  AKTIVITAS_LABEL,
  formatDurasi,
  parseCatatanAktivitas,
  formatTanggalIndo,
  GOAL_LABEL,
  JENIS_MAKAN_LABEL,
  type GoalType,
  type JenisMakan,
} from "@/lib/calc";
import { AdminUserActions } from "@/components/AdminUserActions";

export async function AdminUserDetail({
  userId,
  basePath,
  canManage,
}: {
  userId: string;
  basePath: string;
  canManage: boolean;
}) {
  const me = await getCurrentUser();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      weighIns: { orderBy: { tanggal: "desc" }, take: 50 },
      dailyLogs: {
        orderBy: { tanggal: "desc" },
        take: 30,
        include: {
          entries: { orderBy: { createdAt: "asc" } },
          sleeps: { orderBy: { mulai: "asc" } },
          activities: { orderBy: { createdAt: "asc" } },
          weighIn: true,
        },
      },
    },
  });

  if (!user) notFound();

  // Catat akses, tapi jangan spam saat halaman dimuat ulang otomatis
  if (me) {
    const terakhir = await prisma.adminAuditLog.findFirst({
      where: { adminId: me.id, action: "VIEW_USER", targetId: user.id },
      orderBy: { createdAt: "desc" },
    });
    // eslint-disable-next-line react-hooks/purity
    const sekarang = Date.now();
    const sudahBaruDicatat =
      terakhir && sekarang - terakhir.createdAt.getTime() < 10 * 60 * 1000;
    if (!sudahBaruDicatat) {
      await prisma.adminAuditLog.create({
        data: { adminId: me.id, action: "VIEW_USER", targetId: user.id },
      });
    }
  }

  const bbTerbaru = user.weighIns[0]?.bbKg ?? user.profile?.bbAwalKg ?? null;
  const targetEfektif =
    user.profile && bbTerbaru !== null
      ? hitungTargetNutrisi({
          tinggiCm: user.profile.tinggiCm,
          bbKg: bbTerbaru,
          umur: user.profile.umur,
          jenisKelamin: user.profile.jenisKelamin as "L" | "P",
          aktivitasLevel: normalizeAktivitasLevel(user.profile.aktivitasLevel),
          goal: user.profile.goal as "BULKING" | "CUTTING" | "MAINTAIN",
          surplusKkal: user.profile.targetSurplusKkal,
        })
      : null;

  const totalAsupan = user.dailyLogs.reduce((a, l) => a + l.entries.length, 0);
  const totalTidur = user.dailyLogs.reduce(
    (a, l) => a + l.sleeps.reduce((b, s) => b + s.durasiMenit, 0),
    0
  );
  const totalOlahraga = user.dailyLogs.reduce(
    (a, l) => a + l.activities.reduce((b, x) => b + x.durasiMenit, 0),
    0
  );

  return (
    <div className="space-y-5">
      <Link
        href={basePath}
        className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 hover:text-emerald-700"
      >
        <BackIcon className="w-3.5 h-3.5" /> Semua pengguna
      </Link>

      <div className="bg-white border border-slate-200 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
              {user.name || user.username}
            </h1>
            <p className="text-sm text-slate-500">@{user.username}</p>
          </div>
          <span
            className={`text-[10px] font-bold uppercase tracking-[0.12em] px-2 py-1 border ${
              user.role === "ADMIN"
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-300 text-slate-500"
            }`}
          >
            {isSuperAdminName(user.username) ? "SUPERADMIN" : user.role}
          </span>
        </div>

        {canManage && me && me.id !== user.id && (
          <AdminUserActions
            userId={user.id}
            username={user.username}
            role={user.role}
          />
        )}

        {user.profile ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            {[
              {
                l: "BB Terbaru",
                v: bbTerbaru !== null ? `${bbTerbaru} kg` : "—",
              },
              { l: "Tinggi", v: `${user.profile.tinggiCm} cm` },
              { l: "Umur", v: `${user.profile.umur} th` },
              {
                l: "Tujuan",
                v: GOAL_LABEL[user.profile.goal as GoalType] ?? user.profile.goal,
              },
              { l: "Target", v: targetEfektif ? `${targetEfektif.targetKalori} kkal` : "—" },
              { l: "Protein", v: targetEfektif ? `${targetEfektif.targetProteinG} g` : "—" },
              { l: "Karbo", v: targetEfektif ? `${targetEfektif.targetKarboG} g` : "—" },
              { l: "Lemak", v: targetEfektif ? `${targetEfektif.targetLemakG} g` : "—" },
              { l: "Surplus", v: `${user.profile.targetSurplusKkal} kkal` },
            ].map((x) => (
              <div key={x.l} className="p-2.5 border border-slate-200 bg-slate-50">
                <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
                  {x.l}
                </p>
                <p className="text-sm font-bold text-slate-900">{x.v}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 mt-3">Profil belum diisi.</p>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[
            { l: "Log (30 hr)", v: `${user.dailyLogs.length}`, icon: BedDouble },
            { l: "Asupan", v: `${totalAsupan}`, icon: Utensils },
            { l: "Tidur", v: formatDurasi(totalTidur), icon: Moon },
            { l: "Olahraga", v: formatDurasi(totalOlahraga), icon: Dumbbell },
          ].map((x) => {
            const Icon = x.icon;
            return (
              <div key={x.l} className="p-2.5 border border-slate-200">
                <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500 flex items-center gap-1">
                  <Icon className="w-3 h-3" /> {x.l}
                </p>
                <p className="text-sm font-bold text-slate-900 tabular-nums">{x.v}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 p-4">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 mb-3 flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-emerald-600" /> Riwayat Timbangan
          </h2>
          {user.weighIns.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">Belum ada data.</p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {user.weighIns.map((w) => (
                <div key={w.id} className="py-2 flex items-center justify-between text-sm">
                  <span className="text-slate-600">{formatTanggalIndo(w.tanggal)}</span>
                  <span className="font-bold text-slate-900 tabular-nums">{w.bbKg} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 p-4">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 mb-3">
            Ringkasan Profil
          </h2>
          <dl className="text-sm space-y-1.5">
            {[
              ["Dibuat", formatTanggalIndo(`${user.createdAt.getFullYear()}-${String(user.createdAt.getMonth() + 1).padStart(2, "0")}-${String(user.createdAt.getDate()).padStart(2, "0")}`)],
              [
                "Tanggal lahir",
                user.profile?.tanggalLahir
                  ? formatTanggalIndo(user.profile.tanggalLahir)
                  : "—",
              ],
              ["Jenis kelamin", user.profile?.jenisKelamin === "P" ? "Perempuan" : user.profile ? "Laki-laki" : "—"],
              [
                "Aktivitas",
                user.profile
                  ? AKTIVITAS_LABEL[normalizeAktivitasLevel(user.profile.aktivitasLevel)]
                  : "—",
              ],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-medium text-slate-800 text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-black uppercase tracking-[0.12em] text-slate-900">
          Aktivitas Harian (30 terakhir)
        </h2>
        {user.dailyLogs.length === 0 && (
          <p className="text-sm text-slate-500">Belum ada log harian.</p>
        )}
        {user.dailyLogs.map((log) => (
          <div key={log.id} className="bg-white border border-slate-200">
            <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                {formatTanggalIndo(log.tanggal)}
              </p>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.1em]">
                {log.isGym && (
                  <span className="px-1.5 py-0.5 border border-emerald-600 bg-emerald-600 text-white font-bold">
                    Gym
                  </span>
                )}
                {log.weighIn && (
                  <span className="px-1.5 py-0.5 border border-slate-300 text-slate-600 font-bold">
                    {log.weighIn.bbKg} kg
                  </span>
                )}
              </div>
            </div>

            {log.catatanWorkout && (
              <p className="px-4 pt-2 text-xs text-slate-500">
                Workout: {log.catatanWorkout}
              </p>
            )}
            {log.catatan && (
              <p className="px-4 pt-2 text-xs text-slate-500">Catatan: {log.catatan}</p>
            )}

            {log.entries.length > 0 && (
              <div className="px-4 py-2 divide-y divide-slate-100">
                {log.entries.map((e) => (
                  <div key={e.id} className="py-1.5 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-slate-800">{e.namaSnapshot}</p>
                      <p className="text-[11px] text-slate-500">
                        {JENIS_MAKAN_LABEL[e.jenisMakan as JenisMakan] ?? e.jenisMakan}
                      </p>
                    </div>
                    <div className="text-right whitespace-nowrap tabular-nums">
                      <p className="font-semibold text-slate-800">{Math.round(e.kalori)} kkal</p>
                      <p className="text-[11px] text-slate-500">
                        Protein {Math.round(e.protein)}g · Karbo {Math.round(e.karbo)}g · Lemak {Math.round(e.lemak)}g
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {log.sleeps.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                {log.sleeps.map((s) => (
                  <p key={s.id}>
                    <span className="font-bold uppercase text-[10px] tracking-[0.1em] text-slate-500">
                      {s.tipe === "SIANG" ? "Siang" : "Malam"}
                    </span>{" "}
                    {s.mulai.slice(11)} → {s.bangun.slice(11)} ({formatDurasi(s.durasiMenit)})
                  </p>
                ))}
              </div>
            )}

            {log.activities.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                {log.activities.map((a) => (
                  <p key={a.id}>
                    <span className="font-bold uppercase text-[10px] tracking-[0.1em] text-slate-500">
                      {a.intensitas}
                    </span>{" "}
                    {a.nama} · {formatDurasi(a.durasiMenit)}
                    {(() => {
                      const { kaloriAi, catatan } = parseCatatanAktivitas(
                        a.catatan
                      );
                      return `${kaloriAi !== null ? ` · AI ${Math.round(kaloriAi)} kkal` : ""}${catatan ? ` · ${catatan}` : ""}`;
                    })()}
                  </p>
                ))}
              </div>
            )}

            {log.entries.length === 0 &&
              log.sleeps.length === 0 &&
              log.activities.length === 0 &&
              !log.weighIn && (
                <p className="px-4 py-3 text-xs text-slate-400">
                  Tidak ada aktivitas tercatat.
                </p>
              )}
          </div>
        ))}
      </div>
    </div>
  );
}
