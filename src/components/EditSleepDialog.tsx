"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { getNowLocalString } from "@/lib/calc";

export function EditSleepDialog({
  sleep,
  onSave,
  onClose,
}: {
  sleep: { id: string; mulai: string; bangun: string; tipe: string };
  onSave: (data: {
    mulai: string;
    bangun: string;
    tipe: "MALAM" | "SIANG";
  }) => Promise<void>;
  onClose: () => void;
}) {
  const [mulai, setMulai] = useState(sleep.mulai);
  const [bangun, setBangun] = useState(sleep.bangun);
  const [tipe, setTipe] = useState<"MALAM" | "SIANG">(
    sleep.tipe === "SIANG" ? "SIANG" : "MALAM"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  async function handleSave() {
    setError("");
    if (!mulai || !bangun) {
      setError("Isi jam tidur dan bangun");
      return;
    }
    setSaving(true);
    try {
      await onSave({ mulai, bangun, tipe });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button className="absolute inset-0 bg-black/40" onClick={onClose} aria-label="Tutup" />
      <div className="relative w-full sm:max-w-md bg-white rounded-none p-5 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Ubah Jadwal Tidur</h2>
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
            <label className="block text-xs font-medium text-slate-600 mb-1">Tidur Mulai</label>
            <input
              type="datetime-local"
              max={getNowLocalString()}
              value={mulai}
              onChange={(e) =>
                setMulai(
                  e.target.value > getNowLocalString()
                    ? getNowLocalString()
                    : e.target.value
                )
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Bangun</label>
            <input
              type="datetime-local"
              max={getNowLocalString()}
              value={bangun}
              onChange={(e) =>
                setBangun(
                  e.target.value > getNowLocalString()
                    ? getNowLocalString()
                    : e.target.value
                )
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Jenis</label>
            <select
              value={tipe}
              onChange={(e) => setTipe(e.target.value as "MALAM" | "SIANG")}
              className={inputCls}
            >
              <option value="MALAM">Tidur Malam</option>
              <option value="SIANG">Tidur Siang</option>
            </select>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={onClose}
              className="px-4 py-2.5 border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
