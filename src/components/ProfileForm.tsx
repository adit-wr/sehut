"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AKTIVITAS_LABEL,
  GOAL_DEFAULT_SURPLUS,
  GOAL_LABEL,
  hitungTargetNutrisi,
  hitungUmur,
  type AktivitasLevel,
  type GoalType,
} from "@/lib/calc";
import { Loader2, Sparkles } from "lucide-react";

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
}

export function ProfileForm({ initialProfile, mode = "onboarding" }: ProfileFormProps) {
  const router = useRouter();
  const [tinggiCm, setTinggiCm] = useState(String(initialProfile?.tinggiCm ?? ""));
  const [bbAwalKg, setBbAwalKg] = useState(String(initialProfile?.bbAwalKg ?? ""));
  const [tanggalLahir, setTanggalLahir] = useState(
    initialProfile?.tanggalLahir ?? ""
  );
  const [jenisKelamin, setJenisKelamin] = useState<"L" | "P">(
    (initialProfile?.jenisKelamin as "L" | "P") ?? "L"
  );
  const [aktivitasLevel, setAktivitasLevel] = useState<AktivitasLevel>(
    (initialProfile?.aktivitasLevel as AktivitasLevel) ?? "MODERATE"
  );
  const [goal, setGoal] = useState<GoalType>(
    (initialProfile?.goal as GoalType) ?? "BULKING"
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const umur = tanggalLahir ? hitungUmur(tanggalLahir) : null;

  const preview =
    Number(tinggiCm) > 0 && Number(bbAwalKg) > 0 && umur !== null
      ? hitungTargetNutrisi({
          tinggiCm: Number(tinggiCm),
          bbKg: Number(bbAwalKg),
          umur,
          jenisKelamin,
          aktivitasLevel,
          goal,
          surplusKkal: GOAL_DEFAULT_SURPLUS[goal],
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
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tinggiCm: Number(tinggiCm),
          bbAwalKg: Number(bbAwalKg),
          tanggalLahir,
          jenisKelamin,
          aktivitasLevel,
          goal,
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
  const hariIni = new Date().toISOString().slice(0, 10);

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
            <label className={labelCls}>Tanggal Lahir</label>
            <input
              type="date"
              required
              min="1900-01-01"
              max={hariIni}
              value={tanggalLahir}
              onChange={(e) => setTanggalLahir(e.target.value)}
              className={inputCls}
            />
            <p className="text-xs text-slate-500 mt-1">
              {umur !== null
                ? `Umur: ${umur} tahun (dihitung otomatis)`
                : "Umur dihitung otomatis dari tanggal lahir."}
            </p>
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
          Pilih salah satu. Target kalori & makro dihitung otomatis oleh sistem.
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {(Object.keys(GOAL_LABEL) as GoalType[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setGoal(key)}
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
      </section>

      <section className="bg-white rounded-none border border-slate-200 p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Target Harian (Otomatis)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {preview
              ? `BMR ≈ ${preview.bmr} kkal • TDEE ≈ ${preview.tdee} kkal • ${
                  preview.surplus >= 0 ? "surplus" : "defisit"
                } ${Math.abs(preview.surplus)} kkal`
              : "Isi tinggi badan, berat badan, dan tanggal lahir untuk menghitung target."}
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Kalori (kkal)", value: targetTampil.targetKalori },
            { label: "Protein (g)", value: targetTampil.targetProteinG },
            { label: "Karbo (g)", value: targetTampil.targetKarboG },
            { label: "Lemak (g)", value: targetTampil.targetLemakG },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3 rounded-none border border-slate-200 bg-slate-50"
            >
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className="text-xl font-bold text-slate-900">
                {item.value || "—"}
              </p>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-3">
          Dihitung dari tinggi badan, berat badan, umur, jenis kelamin, level
          aktivitas, dan tujuan program.
        </p>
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
