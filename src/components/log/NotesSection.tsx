"use client";

import { Loader2, Save } from "lucide-react";

export function NotesSection({
  catatan,
  saving,
  onChange,
  onSave,
}: {
  catatan: string;
  saving: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
}) {
  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-none flex items-center justify-center bg-emerald-600 text-white">
          <Save className="w-5 h-5" />
        </span>
        <div>
          <h2 className="font-semibold text-slate-900">Catatan Harian</h2>
          <p className="text-xs text-slate-500">Opsional</p>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <input
            value={catatan}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Contoh: tidur kurang, agak lemas"
            className="w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
          />
        </div>
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2.5 rounded-none border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Simpan Catatan
        </button>
      </div>
    </div>
  );
}
