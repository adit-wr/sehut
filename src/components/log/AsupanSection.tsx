"use client";

import { Copy, Loader2, Pencil, Plus, Trash2, Utensils } from "lucide-react";
import {
  formatTanggalIndo,
  JENIS_MAKAN_LABEL,
  type JenisMakan,
} from "@/lib/calc";
import { LoadingState } from "@/components/LoadingState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { Entry } from "./types";

export function AsupanSection({
  tanggal,
  entries,
  grouped,
  loading,
  onCopyYesterday,
  copying,
  onAdd,
  onEdit,
  onDelete,
  busyId,
  saving,
}: {
  tanggal: string;
  entries: Entry[];
  grouped: Record<string, Entry[]>;
  loading: boolean;
  onCopyYesterday: () => void;
  copying: boolean;
  onAdd: () => void;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  busyId: string | null;
  saving: boolean;
}) {
  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
      <SectionHeader
        icon={Utensils}
        title="Asupan"
        subtitle={formatTanggalIndo(tanggal)}
        actions={
          <>
            <button
              onClick={onCopyYesterday}
              disabled={copying}
              className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-none border border-slate-300 text-slate-600 hover:bg-slate-50 font-medium disabled:opacity-60"
            >
              {copying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copying ? "Menyalin..." : "Salin kemarin"}
            </button>
            <button
              onClick={onAdd}
              disabled={saving}
              className="flex items-center gap-1.5 text-sm px-3.5 py-2 rounded-none bg-emerald-600 text-white hover:bg-emerald-700 font-semibold disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              Tambah Asupan
            </button>
          </>
        }
      />

      {loading ? (
        <LoadingState compact />
      ) : entries.length === 0 ? (
        <div className="py-10 text-center text-slate-500">
          Belum ada asupan tercatat untuk tanggal ini.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {(Object.keys(JENIS_MAKAN_LABEL) as JenisMakan[]).map((key) => {
            const items = grouped[key];
            if (!items || items.length === 0) return null;
            return (
              <div key={key}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  {JENIS_MAKAN_LABEL[key]}
                </h3>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-none overflow-hidden">
                  {items.map((e) => (
                    <div
                      key={e.id}
                      className="px-3.5 py-3 grid grid-cols-[1fr_auto] items-start gap-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 break-words">
                          {e.namaSnapshot}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {e.satuan === "GRAM"
                            ? `${e.gramDihitung} g`
                            : `${e.jumlah} porsi`}
                        </p>
                        <p className="text-sm font-semibold text-slate-800 tabular-nums mt-1">
                          {Math.round(e.kalori)} kkal
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Protein {Math.round(e.protein)}g · Karbo{" "}
                          {Math.round(e.karbo)}g · Lemak {Math.round(e.lemak)}g
                        </p>
                      </div>
                      <div className="flex items-center justify-self-end">
                        <button
                          onClick={() => onEdit(e)}
                          disabled={busyId === e.id}
                          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                          aria-label="Ubah entri"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(e.id)}
                          disabled={busyId === e.id}
                          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          aria-label="Hapus entri"
                        >
                          {busyId === e.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
