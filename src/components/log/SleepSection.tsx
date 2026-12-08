"use client";

import { Moon, Pencil, Plus, Trash2, Loader2 } from "lucide-react";
import { formatDurasi, formatTanggalIndo } from "@/lib/calc";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { LoadingState } from "@/components/LoadingState";
import type { SleepEntry } from "./types";

export function SleepSection({
  tanggal,
  sleeps,
  loading,
  busyId,
  saving,
  onAdd,
  onEdit,
  onDelete,
}: {
  tanggal: string;
  sleeps: SleepEntry[];
  loading: boolean;
  busyId: string | null;
  saving: boolean;
  onAdd: () => void;
  onEdit: (sleep: SleepEntry) => void;
  onDelete: (id: string) => void;
}) {
  const total = sleeps.reduce((a, s) => a + s.durasiMenit, 0);

  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
      <SectionHeader
        icon={Moon}
        title="Jadwal Tidur"
        subtitle={`${formatTanggalIndo(tanggal)} • Total ${formatDurasi(total)}`}
        actions={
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
            Tambah Tidur
          </button>
        }
      />

      {loading ? (
        <LoadingState compact />
      ) : sleeps.length === 0 ? (
        <div className="py-10 text-center text-slate-500">
          Belum ada catatan tidur untuk tanggal ini.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-none overflow-hidden">
            {sleeps.map((s) => (
              <div
                key={s.id}
                className="px-3.5 py-3 grid grid-cols-[1fr_auto] items-start gap-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-[0.12em] px-1.5 py-0.5 border ${
                        s.tipe === "SIANG"
                          ? "border-slate-300 text-slate-500"
                          : "border-emerald-600 bg-emerald-600 text-white"
                      }`}
                    >
                      {s.tipe === "SIANG" ? "Siang" : "Malam"}
                    </span>
                    <p className="text-sm font-medium text-slate-800">
                      {s.tipe === "SIANG" ? "Tidur Siang" : "Tidur Malam"}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500 break-words">
                    {formatTanggalIndo(s.mulai.slice(0, 10))} {s.mulai.slice(11)} →{" "}
                    {formatTanggalIndo(s.bangun.slice(0, 10))} {s.bangun.slice(11)}
                  </p>
                  <p className="text-sm font-semibold text-slate-800 tabular-nums mt-1">
                    {formatDurasi(s.durasiMenit)}
                  </p>
                </div>
                <div className="flex items-center justify-self-end">
                  <button
                    onClick={() => onEdit(s)}
                    disabled={busyId === s.id}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                    aria-label="Ubah tidur"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(s.id)}
                    disabled={busyId === s.id}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    aria-label="Hapus tidur"
                  >
                    {busyId === s.id ? (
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
      )}
    </div>
  );
}
