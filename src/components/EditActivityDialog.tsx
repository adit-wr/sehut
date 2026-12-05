"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";

export interface EditableActivity {
  id: string;
  nama: string;
  durasiMenit: number;
  intensitas: string;
  catatan: string | null;
}

export function EditActivityDialog({
  activity,
  onSave,
  onClose,
}: {
  activity: EditableActivity;
  onSave: (data: {
    nama: string;
    durasiMenit: number;
    intensitas: string;
    catatan: string;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const [nama, setNama] = useState(activity.nama);
  const [durasi, setDurasi] = useState(String(activity.durasiMenit));
  const [intensitas, setIntensitas] = useState(activity.intensitas);
  const [catatan, setCatatan] = useState(activity.catatan ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  async function handleSave() {
    setError("");
    if (!nama.trim()) {
      setError("Nama olahraga wajib diisi");
      return;
    }
    const d = Number(durasi);
    if (!Number.isFinite(d) || d < 1 || d > 600) {
      setError("Durasi harus 1–600 menit");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        nama: nama.trim(),
        durasiMenit: d,
        intensitas,
        catatan,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button className="absolute inset-0 bg-black/40" onClick={onClose} aria-label="Tutup" />
      <div className="relative w-full sm:max-w-md bg-white rounded-none p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Ubah Olahraga</h2>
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
            <label className="block text-xs font-medium text-slate-600 mb-1">Olahraga</label>
            <input value={nama} onChange={(e) => setNama(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Durasi (menit)</label>
              <input
                type="number"
                min={1}
                max={600}
                value={durasi}
                onChange={(e) => setDurasi(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Intensitas</label>
              <select
                value={intensitas}
                onChange={(e) => setIntensitas(e.target.value)}
                className={inputCls}
              >
                <option value="RINGAN">Ringan</option>
                <option value="SEDANG">Sedang</option>
                <option value="BERAT">Berat</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Catatan</label>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: 5 km"
              className={inputCls}
            />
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
