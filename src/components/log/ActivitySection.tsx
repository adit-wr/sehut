"use client";

import { Activity as ActivityIcon, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { formatDurasi, formatTanggalIndo, parseCatatanAktivitas } from "@/lib/calc";
import { INTENSITAS_LABEL } from "@/lib/olahraga";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { LoadingState } from "@/components/LoadingState";
import type { ActivityEntry } from "./types";

export function ActivitySection({
  tanggal,
  activities,
  onAdd,
  onEdit,
  onDelete,
  busyId,
  loading,
  saving,
}: {
  tanggal: string;
  activities: ActivityEntry[];
  onAdd: () => void;
  onEdit: (activity: ActivityEntry) => void;
  onDelete: (id: string) => void;
  busyId: string | null;
  loading: boolean;
  saving: boolean;
}) {
  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6">
      <SectionHeader
        icon={ActivityIcon}
        title="Olahraga"
        subtitle={formatTanggalIndo(tanggal)}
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
            Tambah Olahraga
          </button>
        }
      />

      {loading ? (
        <LoadingState compact />
      ) : activities.length === 0 ? (
        <div className="py-10 text-center text-slate-500">
          Belum ada olahraga tercatat untuk tanggal ini.
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-none overflow-hidden">
            {activities.map((a) => (
              <div
                key={a.id}
                className="px-3.5 py-3 grid grid-cols-[1fr_auto] items-start gap-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 break-words">
                    {a.nama}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {INTENSITAS_LABEL[a.intensitas] ?? a.intensitas} ·{" "}
                    {formatDurasi(a.durasiMenit)}
                  </p>
                  {(() => {
                    const { kaloriAi, catatan } = parseCatatanAktivitas(
                      a.catatan
                    );
                    return (
                      <>
                        {kaloriAi !== null && (
                          <p className="text-sm font-semibold text-slate-800 tabular-nums mt-1">
                            {Math.round(kaloriAi)} kkal
                          </p>
                        )}
                        {catatan && (
                          <p className="text-[11px] text-slate-500 break-words">
                            {catatan}
                          </p>
                        )}
                      </>
                    );
                  })()}
                </div>
                <div className="flex items-center justify-self-end">
                  <button
                    onClick={() => onEdit(a)}
                    disabled={busyId === a.id}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
                    aria-label="Ubah olahraga"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(a.id)}
                    disabled={busyId === a.id}
                    className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    aria-label="Hapus olahraga"
                  >
                    {busyId === a.id ? (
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
