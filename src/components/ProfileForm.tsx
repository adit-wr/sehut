"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AKTIVITAS_LABEL,
  formatTanggalIndo,
  AKTIVITAS_TARGET,
  GOAL_DEFAULT_SURPLUS,
  GOAL_LABEL,
  getTodayString,
  hitungTargetNutrisi,
  hitungUmur,
  normalizeAktivitasLevel,
  type AktivitasLevel,
  type GoalType,
} from "@/lib/calc";
import { Flame, Loader2, Sparkles } from "lucide-react";

interface ProfileFormProps {
  initialProfile?: {
    tinggiCm: number;
    bbAwalKg: number;
    umur: number;
    tanggalLahir?: string | null;
    jenisKelamin: string;
    aktivitasLevel: string;
    goal: string;
    targetSurplusKkal: number;
    targetKalori: number;
    targetProteinG: number;
    targetKarboG: number;
    targetLemakG: number;
  } | null;
  mode?: "onboarding" | "edit";
  bbEfektif?: number;
  bbTerbaru?: { bbKg: number; tanggal: string } | null;
}

export function ProfileForm({
  initialProfile,
  mode = "onboarding",
  bbEfektif,
  bbTerbaru,
}: ProfileFormProps) {
  const router = useRouter();
  const [tinggiCm, setTinggiCm] = useState(String(initialProfile?.tinggiCm ?? ""));
  const [bbAwalKg, setBbAwalKg] = useState(
    String(
      mode === "edit"
        ? (bbEfektif ?? initialProfile?.bbAwalKg ?? "")
        : (initialProfile?.bbAwalKg ?? "")
    )
  );
  const [tanggalLahir, setTanggalLahir] = useState(
    initialProfile?.tanggalLahir ?? ""
  );
  const [jenisKelamin, setJenisKelamin] = useState<"L" | "P">(
    (initialProfile?.jenisKelamin as "L" | "P") ?? "L"
  );
  const [aktivitasLevel, setAktivitasLevel] = useState<AktivitasLevel>(
    normalizeAktivitasLevel(initialProfile?.aktivitasLevel)
  );
  const [goal, setGoal] = useState<GoalType>(
    (initialProfile?.goal as GoalType) ?? "BULKING"
  );
  const [surplus, setSurplus] = useState(
    initialProfile ? String(Math.abs(initialProfile.targetSurplusKkal)) : ""
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const umur = tanggalLahir ? hitungUmur(tanggalLahir) : null;
  // Untuk perhitungan: BB terbaru dari timbangan (jika ada), selain itu BB yang diketik
  const bbHitung =
    bbEfektif && bbEfektif > 0 ? bbEfektif : Number(bbAwalKg);
  // Kedua tujuan maintenance (pertahankan BB / rekomposisi): surplus dikunci 0.
  const surplusTerkunci = goal === "MAINTAIN" || goal === "REKOMPOSISI";
  const surplusMagnitudo = Math.abs(Number(surplus));
  const surplusValid = surplusTerkunci
    ? true
    : surplus.trim() !== "" && Number.isFinite(Number(surplus));
  // Tanda otomatis: cutting = minus, lainnya = plus
  const surplusBertanda = surplusTerkunci
    ? 0
    : goal === "CUTTING"
      ? -surplusMagnitudo
      : surplusMagnitudo;

  const kebutuhanNormal =
    Number(tinggiCm) > 0 && bbHitung > 0 && umur !== null
      ? hitungTargetNutrisi({
          tinggiCm: Number(tinggiCm),
          bbKg: bbHitung,
          umur,
          jenisKelamin,
          aktivitasLevel,
          goal,
          surplusKkal: 0,
        })
      : null;

  const preview = kebutuhanNormal
    ? hitungTargetNutrisi({
        tinggiCm: Number(tinggiCm),
        bbKg: bbHitung,
        umur: umur as number,
        jenisKelamin,
        aktivitasLevel,
        goal,
        surplusKkal: surplusValid ? surplusBertanda : 0,
      })
    : null;

  const targetTampil = preview ?? {
    targetKalori: initialProfile?.targetKalori ?? 0,
    targetProteinG: initialProfile?.targetProteinG ?? 0,
    targetKarboG: initialProfile?.targetKarboG ?? 0,
    targetLemakG: initialProfile?.targetLemakG ?? 0,
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!tanggalLahir || umur === null) {
      setError("Isi tanggal lahir dengan benar");
      return;
    }
    if (!surplusValid) {
      setError("Isi surplus/defisit kalori (boleh 0 untuk maintenance)");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tinggiCm: Number(tinggiCm),
          ...(mode === "edit"
            ? { bbTerbaru: Number(bbAwalKg) }
            : { bbAwalKg: Number(bbAwalKg) }),
          tanggalLahir,
          jenisKelamin,
          aktivitasLevel,
          goal,
          targetSurplusKkal: surplusBertanda,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan profil");
        setLoading(false);
        return;
      }
      setSuccess("Profil & target berhasil disimpan.");
      setLoading(false);
      if (mode === "onboarding") {
        router.replace("/dashboard");
      }
    } catch {
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  }

  const inputCls =
    "w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm bg-white";
  const labelCls =
    "block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 mb-1.5";
  const hariIni = getTodayString();
  const hint = GOAL_DEFAULT_SURPLUS[goal];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3 rounded-none bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {success}
        </div>
      )}

      <section className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900">
            01 · Data Tubuh
          </h2>
          <span className="text-[11px] text-slate-400">
            {umur !== null ? `${umur} tahun` : "umur otomatis"}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Tinggi Badan (cm)</label>
            <input
              type="number"
              min={100}
              max={250}
              required
              value={tinggiCm}
              onChange={(e) => setTinggiCm(e.target.value)}
              placeholder="170"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Berat Badan (kg)</label>
            {mode === "edit" ? (
              <>
                <input
                  type="number"
                  min={20}
                  max={300}
                  step="0.1"
                  required
                  value={bbAwalKg}
                  onChange={(e) => setBbAwalKg(e.target.value)}
                  className={inputCls}
                />
                <p className="text-xs text-slate-500 mt-1">
                  Disimpan sebagai BB terbaru hari ini
                  {bbTerbaru
                    ? ` (sebelumnya ${bbTerbaru.bbKg} kg · ${formatTanggalIndo(bbTerbaru.tanggal)})`
                    : ""}
                  . Data tanggal ini akan ditimpa bila sudah ada.
                </p>
              </>
            ) : (
              <input
                type="number"
                min={20}
                max={300}
                step="0.1"
                required
                value={bbAwalKg}
                onChange={(e) => setBbAwalKg(e.target.value)}
                placeholder="65"
                className={inputCls}
              />
            )}
          </div>
          <div className="min-w-0">
            <label className={labelCls}>Tanggal Lahir</label>
            <input
              type="date"
              required
              min="1900-01-01"
              max={hariIni}
              value={tanggalLahir}
              onChange={(e) =>
                setTanggalLahir(
                  e.target.value > hariIni ? hariIni : e.target.value
                )
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Jenis Kelamin</label>
            <select
              value={jenisKelamin}
              onChange={(e) => setJenisKelamin(e.target.value as "L" | "P")}
              className={inputCls}
            >
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Level Aktivitas</label>
            <select
              value={aktivitasLevel}
              onChange={(e) =>
                setAktivitasLevel(e.target.value as AktivitasLevel)
              }
              className={inputCls}
            >
              {Object.entries(AKTIVITAS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">
              Target olahraga mingguan: ±{AKTIVITAS_TARGET[aktivitasLevel].menit} menit
              ({AKTIVITAS_TARGET[aktivitasLevel].sesi} sesi).
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900">
            02 · Tujuan Program
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {(Object.keys(GOAL_LABEL) as GoalType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setGoal(key);
                setSurplus(String(Math.abs(GOAL_DEFAULT_SURPLUS[key])));
              }}
              className={`h-full text-left p-3.5 rounded-none border-2 text-sm font-medium transition ${
                goal === key
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 hover:border-emerald-300 text-slate-700"
              }`}
            >
              {GOAL_LABEL[key]}
            </button>
          ))}
        </div>

        <div className="mt-5 grid sm:grid-cols-2 gap-4 items-start">
          <div className="p-4 border border-slate-200 bg-slate-50">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-emerald-600" />
              Kebutuhan Normal (TDEE)
            </p>
            <p className="text-2xl font-black text-slate-900 mt-1">
              {kebutuhanNormal ? `${kebutuhanNormal.tdee} kkal` : "—"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {kebutuhanNormal
                ? `BMR ${kebutuhanNormal.bmr} kkal · kalori untuk mempertahankan berat badan saat ini`
                : "Isi tinggi, berat badan, dan tanggal lahir dulu."}
            </p>
          </div>

          <div>
            <label className={labelCls}>Surplus / Defisit Kalori (kkal)</label>
            <div className="flex">
              <span className="px-3 py-2.5 border border-r-0 border-slate-300 bg-slate-100 text-sm font-bold text-slate-700">
                {surplusTerkunci ? "±" : goal === "CUTTING" ? "−" : "+"}
              </span>
              <input
                type="number"
                step="50"
                min={0}
                max={1000}
                required
                disabled={surplusTerkunci}
                value={surplusTerkunci ? "0" : surplus}
                onChange={(e) => setSurplus(e.target.value.replace("-", ""))}
                placeholder={String(Math.abs(hint))}
                className={`${inputCls} disabled:bg-slate-100 disabled:text-slate-500`}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {surplusTerkunci
                ? "Maintenance: surplus dikunci 0 (mempertahankan berat atau rekomposisi)."
                : (
                  <>
                    Isi angkanya saja. Tanda otomatis:{" "}
                    <strong>{goal === "CUTTING" ? "−" : "+"}</strong> untuk tujuan
                    ini.
                  </>
                )}
            </p>
            {preview && surplusValid && (
              <p className="text-xs text-slate-700 mt-2 font-medium">
                Target kalori: {kebutuhanNormal?.tdee ?? 0}{" "}
                {surplusBertanda >= 0 ? "+" : "−"}{" "}
                {Math.abs(surplusBertanda)} ={" "}
                <span className="text-emerald-700">{preview.targetKalori} kkal</span>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            03 · Target Harian
          </h2>
          <span className="text-[11px] text-slate-400">otomatis</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Kalori (kkal)", value: targetTampil.targetKalori, range: null },
            {
              label: "Protein (g)",
              value: targetTampil.targetProteinG,
              range: preview ? `${preview.proteinMinG}–${preview.proteinMaxG}` : null,
            },
            {
              label: "Karbo (g)",
              value: targetTampil.targetKarboG,
              range: preview ? `${preview.karboMinG}–${preview.karboMaxG}` : null,
            },
            {
              label: "Lemak (g)",
              value: targetTampil.targetLemakG,
              range: preview ? `${preview.lemakMinG}–${preview.lemakMaxG}` : null,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3 rounded-none border border-slate-200 bg-slate-50 text-center"
            >
              <p className="text-[11px] uppercase tracking-[0.08em] text-slate-500">
                {item.label}
              </p>
              <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
                {item.value || "—"}
              </p>
              {item.range && (
                <p className="text-[10px] text-slate-500 tabular-nums">
                  {item.range}
                </p>
              )}
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-3">
          Dihitung dari tinggi badan, berat badan, umur, jenis kelamin, level
          aktivitas, tujuan, dan surplus kalori yang Anda isi.
        </p>
      </section>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {mode === "onboarding" ? "Simpan & Lihat Dashboard" : "Simpan Perubahan"}
      </button>
    </form>
  );
}
