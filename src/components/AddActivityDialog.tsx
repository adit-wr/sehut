"use client";

import { useState } from "react";
import { Activity, Loader2, Plus, Sparkles, X } from "lucide-react";
import { INTENSITAS_LABEL, OLAHRAGA } from "@/lib/olahraga";
import { bolehKirim } from "@/lib/throttle";
import { Countdown } from "@/components/Countdown";

export interface ActivityPayload {
  nama: string;
  durasiMenit: number;
  intensitas: string;
  detail: string;
  kaloriTerbakar: number;
}

export function AddActivityDialog({
  onAdd,
  onClose,
}: {
  onAdd: (payload: ActivityPayload) => Promise<void>;
  onClose: () => void;
}) {
  const [nama, setNama] = useState("Gym");
  const [namaLain, setNamaLain] = useState("");
  const [durasi, setDurasi] = useState("");
  const [intensitas, setIntensitas] = useState<"RINGAN" | "SEDANG" | "BERAT">(
    "SEDANG"
  );
  const [detail, setDetail] = useState("");
  const [estimasi, setEstimasi] = useState<{
    kaloriTerbakar: number;
    catatan?: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  function ubah(fn: () => void) {
    fn();
    setEstimasi(null);
    setAiMessage("");
    setError("");
  }

  async function handleHitung() {
    if (!bolehKirim("activity-ai")) return;
    setError("");
    setAiMessage("");
    const namaFinal = nama === "Lainnya" ? namaLain.trim() : nama;
    const durasiNum = Number(durasi);
    if (!namaFinal) {
      setError("Isi nama olahraga");
      return;
    }
    if (!Number.isFinite(durasiNum) || durasiNum < 1 || durasiNum > 600) {
      setError("Durasi harus 1–600 menit");
      return;
    }
    if (namaFinal.toLowerCase() === "gym" && detail.trim().length < 3) {
      setError("Isi gerakan gym hari ini (mis. pull day, bench press)");
      return;
    }
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: namaFinal,
          durasiMenit: durasiNum,
          intensitas,
          detail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) {
          const retry = Number(res.headers.get("Retry-After")) || 60;
          setCooldownUntil(Date.now() + retry * 1000);
        }
        throw new Error(data.error || "Gagal menghitung kalori");
      }
      setEstimasi(data.estimate);
      setAiMessage(
        data.estimate.catatan
          ? `Asumsi Gemini: ${data.estimate.catatan}`
          : "Estimasi siap. Periksa sebelum menambahkan."
      );
    } catch (err) {
      setAiMessage(
        err instanceof Error ? err.message : "Gagal menghitung kalori"
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit() {
    if (!bolehKirim("activity-add")) return;
    setError("");
    const namaFinal = nama === "Lainnya" ? namaLain.trim() : nama;
    const durasiNum = Number(durasi);
    if (!namaFinal) {
      setError("Isi nama olahraga");
      return;
    }
    if (!Number.isFinite(durasiNum) || durasiNum < 1 || durasiNum > 600) {
      setError("Durasi harus 1–600 menit");
      return;
    }
    if (!estimasi) {
      setError("Hitung kalori dengan AI terlebih dahulu");
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        nama: namaFinal,
        durasiMenit: durasiNum,
        intensitas,
        detail,
        kaloriTerbakar: estimasi.kaloriTerbakar,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah olahraga");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button className="absolute inset-0 bg-black/40" onClick={onClose} aria-label="Tutup" />
      <div className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-none p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" />
            Tambah Olahraga
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100" aria-label="Tutup">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-none bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Olahraga
              </label>
              <select
                value={nama}
                onChange={(e) => ubah(() => setNama(e.target.value))}
                className={inputCls}
              >
                {OLAHRAGA.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
            {nama === "Lainnya" && (
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Olahraga
                </label>
                <input
                  value={namaLain}
                  maxLength={60}
                  onChange={(e) => ubah(() => setNamaLain(e.target.value))}
                  placeholder="Contoh: Panjat Tebing"
                  className={inputCls}
                />
              </div>
            )}
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Durasi (menit)
              </label>
              <input
                type="number"
                min={1}
                max={600}
                value={durasi}
                onChange={(e) => ubah(() => setDurasi(e.target.value))}
                placeholder="60"
                className={inputCls}
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Intensitas
              </label>
              <select
                value={intensitas}
                onChange={(e) =>
                  ubah(() =>
                    setIntensitas(e.target.value as "RINGAN" | "SEDANG" | "BERAT")
                  )
                }
                className={inputCls}
              >
                <option value="RINGAN">Ringan</option>
                <option value="SEDANG">Sedang</option>
                <option value="BERAT">Berat</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {nama === "Gym"
                  ? "Gerakan hari ini (wajib)"
                  : "Detail (opsional)"}
              </label>
              <input
                value={detail}
                maxLength={300}
                onChange={(e) => ubah(() => setDetail(e.target.value))}
                placeholder={
                  nama === "Gym"
                    ? "Contoh: pull day, lat pulldown, row, curl"
                    : "Contoh: 5 km atau 3 set"
                }
                className={inputCls}
              />
              {nama === "Gym" && (
                <p className="text-xs text-slate-500 mt-1">
                  Wajib diisi agar AI bisa memperkirakan kalori terbakar.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleHitung}
            disabled={aiLoading}
            className="w-full py-2.5 px-4 rounded-none border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 text-sm font-semibold flex items-center justify-center gap-2"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Hitung Kalori dengan AI
          </button>

          <div className="border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] leading-relaxed text-emerald-800">
            <strong className="font-bold uppercase tracking-[0.08em]">
              Token AI dibatasi.
            </strong>{" "}
            Isi durasi dan detail gerakan seperlunya. Input di luar konteks
            olahraga akan dijeda 10 menit.
          </div>

          {aiMessage && <p className="text-xs text-emerald-700">{aiMessage}</p>}
          {cooldownUntil && (
            <p className="text-xs text-red-600 flex items-center gap-1.5 border border-red-200 bg-red-50 px-3 py-2">
              AI dijeda sementara: <Countdown until={cooldownUntil} />
            </p>
          )}

          {estimasi && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
              <div className="p-2 border border-emerald-200 bg-emerald-50">
                <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
                  Kalori terbakar
                </p>
                <p className="font-bold text-sm text-emerald-700 tabular-nums">
                  {Math.round(estimasi.kaloriTerbakar)}
                </p>
              </div>
              <div className="p-2 border border-slate-200 bg-slate-50">
                <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
                  Durasi
                </p>
                <p className="font-bold text-sm text-slate-800 tabular-nums">
                  {durasi || 0} mnt
                </p>
              </div>
              <div className="p-2 border border-slate-200 bg-slate-50 col-span-2 sm:col-span-1">
                <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
                  Intensitas
                </p>
                <p className="font-bold text-sm text-slate-800">
                  {INTENSITAS_LABEL[intensitas]}
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-none border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving || !estimasi}
              title={!estimasi ? "Hitung kalori dengan AI terlebih dahulu" : undefined}
              className="flex-1 py-2.5 px-4 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Tambah Olahraga
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
