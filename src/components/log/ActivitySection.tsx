"use client";

import { Activity as ActivityIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { formatDurasi, parseCatatanAktivitas } from "@/lib/calc";
import { INTENSITAS_LABEL } from "@/lib/olahraga";
import type { ActivityEntry } from "./types";

export function ActivitySection({
  activities,
  onAdd,
  onEdit,
  onDelete,
}: {
  activities: ActivityEntry[];
  onAdd: () => void;
  onEdit: (activity: ActivityEntry) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-none flex items-center justify-center bg-emerald-600 text-white">
          <ActivityIcon className="w-5 h-5" />
        </span>
        <div>
          <h2 className="font-semibold text-slate-900">Olahraga</h2>
          <p className="text-xs text-slate-500">
            Total {formatDurasi(activities.reduce((a, x) => a + x.durasiMenit, 0))}
          </p>
        </div>
      </div>

      {activities.length > 0 && (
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
                  const { kaloriAi, catatan } = parseCatatanAktivitas(a.catatan);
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
                  className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-emerald-50 hover:text-emerald-600"
                  aria-label="Ubah olahraga"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDelete(a.id)}
                  className="w-8 h-8 flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Hapus olahraga"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={onAdd}
        className="w-full px-4 py-2.5 rounded-none border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-sm font-semibold flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" /> Tambah Olahraga
      </button>
    </div>
  );
}
