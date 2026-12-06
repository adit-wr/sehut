"use client";

import { Check, Loader2, Scale } from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { LoadingState } from "@/components/LoadingState";

export function WeighInSection({
  weighIn,
  bbInput,
  savingBb,
  onInput,
  onSave,
  onDelete,
  loading,
}: {
  weighIn: { id: string; bbKg: number } | null;
  bbInput: string;
  savingBb: boolean;
  onInput: (value: string) => void;
  onSave: () => void;
  onDelete: () => void;
  loading: boolean;
}) {
  const inputCls =
    "w-full px-3 py-2 rounded-none border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white";

  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6 space-y-4">
      <SectionHeader
        icon={Scale}
        title="Timbang Berat Badan"
        subtitle="Catat berat badan pada tanggal ini"
      />
      {loading ? (
        <LoadingState compact />
      ) : (
      <>
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Berat Badan (kg)
          </label>
          <input
            type="number"
            step="0.1"
            min={20}
            max={300}
            value={bbInput}
            onChange={(e) => onInput(e.target.value)}
            placeholder="65.5"
            className={inputCls}
          />
        </div>
        <button
          onClick={onSave}
          disabled={savingBb || !bbInput}
          className="px-4 py-2 rounded-none bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center gap-2"
        >
          {savingBb && <Loader2 className="w-4 h-4 animate-spin" />}
          Simpan BB
        </button>
      </div>
      {weighIn && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs text-emerald-700 flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Tersimpan: {weighIn.bbKg} kg
          </p>
          <button
            onClick={onDelete}
            className="text-xs text-slate-400 hover:text-red-600 underline"
          >
            Hapus
          </button>
        </div>
      )}
      </>
      )}
    </div>
  );
}
