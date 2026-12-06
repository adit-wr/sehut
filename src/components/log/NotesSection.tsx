"use client";

import { Loader2, Save } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { LoadingState } from "@/components/LoadingState";

export function NotesSection({
  catatan,
  saving,
  onChange,
  onSave,
  loading,
}: {
  catatan: string;
  saving: boolean;
  onChange: (value: string) => void;
  onSave: () => void;
  loading: boolean;
}) {
  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6 space-y-4">
      <SectionHeader
        icon={Save}
        title="Catatan Harian"
        subtitle="Opsional"
      />
      {loading ? (
        <LoadingState compact />
      ) : (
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
      )}
    </div>
  );
}
