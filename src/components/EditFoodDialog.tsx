"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { JENIS_MAKAN_LABEL, type JenisMakan } from "@/lib/calc";

export interface EditableEntry {
  id: string;
  jenisMakan: string;
  namaSnapshot: string;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
}

export function EditFoodDialog({
  entry,
  onSave,
  onClose,
}: {
  entry: EditableEntry;
  onSave: (data: {
    namaSnapshot: string;
    jenisMakan: JenisMakan;
    kalori: number;
    protein: number;
    karbo: number;
    lemak: number;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const [nama, setNama] = useState(entry.namaSnapshot);
  const [jenis, setJenis] = useState<JenisMakan>(entry.jenisMakan as JenisMakan);
  const [kalori, setKalori] = useState(String(entry.kalori));
  const [protein, setProtein] = useState(String(entry.protein));
  const [karbo, setKarbo] = useState(String(entry.karbo));
  const [lemak, setLemak] = useState(String(entry.lemak));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  async function handleSave() {
    setError("");
    if (!nama.trim()) {
      setError("Nama makanan wajib diisi");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        namaSnapshot: nama.trim(),
        jenisMakan: jenis,
        kalori: Number(kalori) || 0,
        protein: Number(protein) || 0,
        karbo: Number(karbo) || 0,
        lemak: Number(lemak) || 0,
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
          <h2 className="font-bold text-slate-900">Ubah Makanan</h2>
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
            <label className="block text-xs font-medium text-slate-600 mb-1">Nama</label>
            <input value={nama} onChange={(e) => setNama(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Waktu Makan
            </label>
            <select
              value={jenis}
              onChange={(e) => setJenis(e.target.value as JenisMakan)}
              className={inputCls}
            >
              {(Object.keys(JENIS_MAKAN_LABEL) as JenisMakan[]).map((k) => (
                <option key={k} value={k}>
                  {JENIS_MAKAN_LABEL[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Kalori", value: kalori, set: setKalori },
              { label: "Protein (g)", value: protein, set: setProtein },
              { label: "Karbo (g)", value: karbo, set: setKarbo },
              { label: "Lemak (g)", value: lemak, set: setLemak },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {f.label}
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  className={inputCls}
                />
              </div>
            ))}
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
