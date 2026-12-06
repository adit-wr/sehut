"use client";

import { useState } from "react";
import { Loader2, Moon, Plus, X } from "lucide-react";
import { getNowLocalString } from "@/lib/calc";
import { bolehKirim } from "@/lib/throttle";

export interface SleepPayload {
  mulai: string;
  bangun: string;
  tipe: "MALAM" | "SIANG";
}

export function AddSleepDialog({
  onAdd,
  onClose,
}: {
  onAdd: (payload: SleepPayload) => Promise<void>;
  onClose: () => void;
}) {
  const [mulai, setMulai] = useState("");
  const [bangun, setBangun] = useState("");
  const [tipe, setTipe] = useState<"MALAM" | "SIANG">("MALAM");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";
  const sekarang = getNowLocalString();
  const clamp = (value: string) => (value > sekarang ? sekarang : value);

  async function handleSubmit() {
    if (!bolehKirim("sleep-add")) return;
    setError("");
    if (!mulai || !bangun) {
      setError("Isi jam tidur dan jam bangun");
      return;
    }
    if (bangun <= mulai) {
      setError("Jam bangun harus setelah jam tidur");
      return;
    }
    setSaving(true);
    try {
      await onAdd({ mulai, bangun, tipe });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tidur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button className="absolute inset-0 bg-black/40" onClick={onClose} aria-label="Tutup" />
      <div className="relative w-full sm:max-w-md bg-white rounded-none p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Moon className="w-5 h-5 text-emerald-600" />
            Tambah Tidur
          </h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100" aria-label="Tutup">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Tidur Mulai
            </label>
            <input
              type="datetime-local"
              max={sekarang}
              value={mulai}
              onChange={(e) => setMulai(clamp(e.target.value))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Bangun
            </label>
            <input
              type="datetime-local"
              max={sekarang}
              value={bangun}
              onChange={(e) => setBangun(clamp(e.target.value))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Jenis
            </label>
            <select
              value={tipe}
              onChange={(e) => setTipe(e.target.value as "MALAM" | "SIANG")}
              className={inputCls}
            >
              <option value="MALAM">Tidur Malam</option>
              <option value="SIANG">Tidur Siang</option>
            </select>
          </div>

          <p className="text-xs text-slate-500">
            Tidur dicatat pada tanggal bangun. Contoh: tidur Jumat 23:00,
            bangun Sabtu 05:00 → tercatat Sabtu.
          </p>

          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="px-4 py-2.5 border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Tambah Tidur
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
