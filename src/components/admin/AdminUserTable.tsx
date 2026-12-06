import Link from "next/link";
import { prisma } from "@/lib/db";
import { Users, ChevronRight, ShieldCheck } from "lucide-react";
import { formatTanggalIndo } from "@/lib/calc";
import { getUserTimeZone } from "@/lib/timezone";

const PER_PAGE = 25;

export async function AdminUserTable({
  searchParams,
  basePath,
  showAudit,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
  basePath: string;
  showAudit: boolean;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 50);
  const page = Math.max(1, Number(sp.page) || 1);
  const where = q
    ? {
        OR: [
          { username: { contains: q, mode: "insensitive" as const } },
          { name: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PER_PAGE,
    take: PER_PAGE,
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      createdAt: true,
      profile: {
        select: {
          bbAwalKg: true,
          tinggiCm: true,
          goal: true,
          targetKalori: true,
        },
      },
      _count: { select: { dailyLogs: true, weighIns: true } },
    },
    }),
  ]);

  const totalUser = total;
  const totalAdmin = await prisma.user.count({ where: { role: "ADMIN" } });
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const timeZone = await getUserTimeZone();
  const auditLogs = showAudit
    ? await prisma.adminAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
      })
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">
            {showAudit ? "Kontrol Pengguna & Admin" : "Daftar Pengguna"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {showAudit
              ? "Super admin: kelola role admin dan paksa logout pengguna."
              : "Lihat akun pengguna. Perubahan role hanya oleh super admin."}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="px-3 py-2 border border-slate-200 bg-white">
            <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500 flex items-center gap-1">
              <Users className="w-3 h-3" /> Total
            </p>
            <p className="text-xl font-black text-slate-900 tabular-nums">{totalUser}</p>
          </div>
          <div className="px-3 py-2 border border-slate-200 bg-white">
            <p className="text-[10px] uppercase tracking-[0.12em] text-slate-500 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Admin
            </p>
            <p className="text-xl font-black text-emerald-700 tabular-nums">{totalAdmin}</p>
          </div>
        </div>
      </div>

      <form
        action={basePath}
        className="flex gap-2 bg-white border border-slate-200 p-2"
      >
        <input
          name="q"
          defaultValue={q}
          placeholder="Cari username atau nama..."
          className="flex-1 px-3 py-2 border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="submit"
          className="px-4 py-2 bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
        >
          Cari
        </button>
      </form>

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-[0.12em] text-slate-500 border-b border-slate-200">
              <th className="py-2.5 px-3 font-bold">Pengguna</th>
              <th className="py-2.5 px-3 font-bold">Role</th>
              <th className="py-2.5 px-3 font-bold text-right">BB / TB</th>
              <th className="py-2.5 px-3 font-bold text-right">Target</th>
              <th className="py-2.5 px-3 font-bold text-right">Log</th>
              <th className="py-2.5 px-3 font-bold text-right">Timbangan</th>
              <th className="py-2.5 px-3 font-bold">Dibuat</th>
              <th className="py-2.5 px-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="py-3 px-3">
                  <p className="font-semibold text-slate-800">
                    {u.name || u.username}
                  </p>
                  <p className="text-xs text-slate-500">@{u.username}</p>
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-[0.12em] px-1.5 py-0.5 border ${
                      u.role === "ADMIN"
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-slate-300 text-slate-500"
                    }`}
                  >
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-3 text-right whitespace-nowrap">
                  {u.profile
                    ? `${u.profile.bbAwalKg} kg / ${u.profile.tinggiCm} cm`
                    : "—"}
                </td>
                <td className="py-3 px-3 text-right whitespace-nowrap">
                  {u.profile ? `${u.profile.targetKalori} kkal` : "—"}
                </td>
                <td className="py-3 px-3 text-right">{u._count.dailyLogs}</td>
                <td className="py-3 px-3 text-right">{u._count.weighIns}</td>
                <td className="py-3 px-3 whitespace-nowrap text-xs text-slate-500">
                  {formatTanggalIndo(
                    `${u.createdAt.getFullYear()}-${String(u.createdAt.getMonth() + 1).padStart(2, "0")}-${String(u.createdAt.getDate()).padStart(2, "0")}`
                  )}
                </td>
                <td className="py-3 px-3 text-right">
                  <Link
                    href={`${basePath}/${u.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600 hover:border-emerald-600 hover:text-emerald-700"
                  >
                    Detail <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  Belum ada pengguna.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showAudit && (
      <div className="bg-white border border-slate-200 p-4">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 mb-3">
          Aktivitas Admin (10 terakhir)
        </h2>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada aktivitas.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="py-2 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-bold uppercase tracking-[0.1em] text-slate-700">
                  {log.action}
                </span>
                <span className="text-slate-400 truncate">
                  target: {log.targetId ?? "—"}
                </span>
                <span className="text-slate-400 whitespace-nowrap">
                  {log.createdAt.toLocaleString("id-ID", {
                    timeZone,
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <p className="text-slate-500">
          Halaman {page} dari {totalPages} · {total} pengguna
        </p>
        <div className="flex gap-2">
          {page > 1 && (
            <Link
              href={`${basePath}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}`}
              className="px-3 py-1.5 border border-slate-300 font-bold uppercase text-[11px] tracking-[0.12em] text-slate-600 hover:border-emerald-600 hover:text-emerald-700"
            >
              Sebelumnya
            </Link>
          )}
          {page < totalPages && (
            <Link
              href={`${basePath}?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}`}
              className="px-3 py-1.5 border border-slate-300 font-bold uppercase text-[11px] tracking-[0.12em] text-slate-600 hover:border-emerald-600 hover:text-emerald-700"
            >
              Berikutnya
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
