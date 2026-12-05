"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AKTIVITAS_LABEL,
  GOAL_DEFAULT_SURPLUS,
  GOAL_LABEL,
  hitungTargetNutrisi,
  type AktivitasLevel,
  type GoalType,
} from "@/lib/calc";
import { Loader2, Sparkles } from "lucide-react";

interface ProfileFormProps {
  initialProfile?: {
    tinggiCm: number;
    bbAwalKg: number;
    umur: number;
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
}

export function ProfileForm({ initialProfile, mode = "onboarding" }: ProfileFormProps) {
  const router = useRouter();
  const [tinggiCm, setTinggiCm] = useState(String(initialProfile?.tinggiCm ?? ""));
  const [bbAwalKg, setBbAwalKg] = useState(String(initialProfile?.bbAwalKg ?? ""));
  const [umur, setUmur] = useState(String(initialProfile?.umur ?? ""));
  const [jenisKelamin, setJenisKelamin] = useState<"L" | "P">(
    (initialProfile?.jenisKelamin as "L" | "P") ?? "L"
  );
  const [aktivitasLevel, setAktivitasLevel] = useState<AktivitasLevel>(
    (initialProfile?.aktivitasLevel as AktivitasLevel) ?? "MODERATE"
  );
  const [goal, setGoal] = useState<GoalType>(
    (initialProfile?.goal as GoalType) ?? "BULKING"
  );
  const [targetSurplusKkal, setTargetSurplusKkal] = useState(
    String(initialProfile?.targetSurplusKkal ?? GOAL_DEFAULT_SURPLUS.BULKING)
  );
  const [targetKalori, setTargetKalori] = useState(
    String(initialProfile?.targetKalori ?? "")
  );
  const [targetProteinG, setTargetProteinG] = useState(
    String(initialProfile?.targetProteinG ?? "")
  );
  const [targetKarboG, setTargetKarboG] = useState(
    String(initialProfile?.targetKarboG ?? "")
  );
  const [targetLemakG, setTargetLemakG] = useState(
    String(initialProfile?.targetLemakG ?? "")
  );
  const [overridden, setOverridden] = useState(mode === "edit");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const preview =
    Number(tinggiCm) > 0 && Number(bbAwalKg) > 0 && Number(umur) > 0
      ? hitungTargetNutrisi({
          tinggiCm: Number(tinggiCm),
          bbKg: Number(bbAwalKg),
          umur: Number(umur),
          jenisKelamin,
          aktivitasLevel,
          goal,
          surplusKkal: Number(targetSurplusKkal) || GOAL_DEFAULT_SURPLUS[goal],
        })
      : null;

  const tampilTargetKalori = !overridden && preview ? preview.targetKalori : Number(targetKalori);
  const tampilTargetProteinG = !overridden && preview ? preview.targetProteinG : Number(targetProteinG);
  const tampilTargetKarboG = !overridden && preview ? preview.targetKarboG : Number(targetKarboG);
  const tampilTargetLemakG = !overridden && preview ? preview.targetLemakG : Number(targetLemakG);

  function changeGoal(next: GoalType) {
    setGoal(next);
    setTargetSurplusKkal(String(GOAL_DEFAULT_SURPLUS[next]));
    setOverridden(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tinggiCm: Number(tinggiCm),
          bbAwalKg: Number(bbAwalKg),
          umur: Number(umur),
          jenisKelamin,
          aktivitasLevel,
          goal,
          targetSurplusKkal: Number(targetSurplusKkal),
          targetKalori: tampilTargetKalori,
          targetProteinG: tampilTargetProteinG,
          targetKarboG: tampilTargetKarboG,
          targetLemakG: tampilTargetLemakG,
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
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  }

  const inputCls =
    "w-full px-3.5 py-2.5 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-sm bg-white";
  const labelCls = "block text-sm font-medium text-slate-700 mb-1";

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

      <section className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Data Tubuh Saat Ini</h2>
        <div className="grid sm:grid-cols-3 gap-4">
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
          </div>
          <div>
            <label className={labelCls}>Umur (tahun)</label>
            <input
              type="number"
              min={10}
              max={100}
              required
              value={umur}
              onChange={(e) => setUmur(e.target.value)}
              placeholder="25"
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
          </div>
        </div>
      </section>

      <section className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <h2 className="font-semibold text-slate-900 mb-1">Tujuan Program</h2>
        <p className="text-xs text-slate-500 mb-4">
          Pilih salah satu. Target kalori & makro akan disesuaikan otomatis.
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {(Object.keys(GOAL_LABEL) as GoalType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => changeGoal(key)}
              className={`text-left p-3.5 rounded-none border-2 text-sm font-medium transition ${
                goal === key
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 hover:border-emerald-300 text-slate-700"
              }`}
            >
              {GOAL_LABEL[key]}
            </button>
          ))}
        </div>
        <div className="mt-4 grid sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>
              Surplus/Defisit Kalori Harian (kkal)
            </label>
            <input
              type="number"
              value={targetSurplusKkal}
              onChange={(e) => {
                setTargetSurplusKkal(e.target.value);
                setOverridden(false);
              }}
              className={inputCls}
            />
            <p className="text-xs text-slate-500 mt-1">
              Bulking biasanya +300, maintain 0, cutting −400.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              Target Harian
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {preview
                ? `BMR ≈ ${preview.bmr} kkal • TDEE ≈ ${preview.tdee} kkal • ${
                    preview.surplus >= 0 ? "surplus" : "defisit"
                  } ${Math.abs(preview.surplus)} kkal`
                : "Isi data tubuh untuk melihat rekomendasi otomatis."}
            </p>
          </div>
          {mode === "edit" && (
            <button
              type="button"
              onClick={() => setOverridden(false)}
              className="text-xs text-emerald-600 hover:underline font-medium"
            >
              Pakai rekomendasi
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>Kalori (kkal)</label>
            <input
              type="number"
              min={1200}
              required
              value={!overridden && preview ? preview.targetKalori : targetKalori}
              onChange={(e) => {
                setTargetKalori(e.target.value);
                setOverridden(true);
              }}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Protein (g)</label>
            <input
              type="number"
              min={20}
              required
              value={!overridden && preview ? preview.targetProteinG : targetProteinG}
              onChange={(e) => {
                setTargetProteinG(e.target.value);
                setOverridden(true);
              }}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Karbo (g)</label>
            <input
              type="number"
              min={20}
              required
              value={!overridden && preview ? preview.targetKarboG : targetKarboG}
              onChange={(e) => {
                setTargetKarboG(e.target.value);
                setOverridden(true);
              }}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Lemak (g)</label>
            <input
              type="number"
              min={10}
              required
              value={!overridden && preview ? preview.targetLemakG : targetLemakG}
              onChange={(e) => {
                setTargetLemakG(e.target.value);
                setOverridden(true);
              }}
              className={inputCls}
            />
          </div>
        </div>
      </section>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
        {mode === "onboarding" ? "Simpan & Lihat Dashboard" : "Simpan Perubahan"}
      </button>
    </form>
  );
}
