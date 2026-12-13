"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Dumbbell } from "lucide-react";

export interface AktivitasHarian {
  nama: string;
  durasiMenit: number;
  kaloriTerbakar: number;
}

interface TitikAktivitas {
  label: string;
  olahragaMenit: number;
  kaloriTerbakar: number;
  aktivitas: AktivitasHarian[];
}

function TooltipAktivitas({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: TitikAktivitas }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="border border-slate-300 bg-white p-2.5 text-xs max-w-56">
      <p className="font-bold uppercase tracking-[0.1em] text-slate-700">
        {d.label}
      </p>
      <p className="tabular-nums text-slate-600 mt-0.5">
        {d.olahragaMenit} menit · {d.kaloriTerbakar} kkal terbakar
      </p>
      {d.aktivitas.length > 0 ? (
        <ul className="mt-1.5 space-y-0.5 border-t border-slate-200 pt-1.5">
          {d.aktivitas.map((a, i) => (
            <li key={`${a.nama}-${i}`} className="text-slate-600">
              <span className="font-semibold text-slate-800">{a.nama}</span> ·{" "}
              {a.durasiMenit} mnt
              {a.kaloriTerbakar > 0 ? ` · ${a.kaloriTerbakar} kkal` : ""}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-400 mt-1">Tidak ada olahraga</p>
      )}
    </div>
  );
}

export function ActivityChart({
  data,
  targetHarian,
  targetMingguan,
}: {
  data: TitikAktivitas[];
  targetHarian: number;
  targetMingguan: number;
}) {
  const chart = data.map((d) => ({
    ...d,
    target: targetHarian,
  }));
  const adaData = data.some((d) => d.olahragaMenit > 0);

  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
          <Dumbbell className="w-4 h-4 text-emerald-600" />
          Grafik Aktivitas Harian
        </h2>
        <span className="text-xs text-slate-500 tabular-nums">
          Target {targetHarian} mnt/hari
          <span className="hidden sm:inline"> ({targetMingguan} mnt/minggu)</span>
        </span>
      </div>
      {!adaData ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Belum ada aktivitas tercatat pada rentang ini.
        </p>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chart}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-slate-200)"
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                tickFormatter={(v: string) => v.split(" ").slice(0, 2).join(" ")}
              />
              <YAxis
                width={34}
                tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                unit=" m"
              />
              <Tooltip content={<TooltipAktivitas />} />
              <Bar dataKey="olahragaMenit" fill="#dc2626" name="Menit" />
              <Line
                type="monotone"
                dataKey="target"
                stroke="var(--color-slate-500)"
                strokeDasharray="5 5"
                strokeWidth={1.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
