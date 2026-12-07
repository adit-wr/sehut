"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Beef, Droplet, Wheat, type LucideIcon } from "lucide-react";

const IKON: Record<"protein" | "karbo" | "lemak", LucideIcon> = {
  protein: Beef,
  karbo: Wheat,
  lemak: Droplet,
};

export function MacroChart({
  title,
  dataKey,
  color,
  target,
  targetMin,
  targetMax,
  data,
}: {
  title: string;
  dataKey: "protein" | "karbo" | "lemak";
  color: string;
  target: number;
  targetMin?: number;
  targetMax?: number;
  data: { label: string; protein: number; karbo: number; lemak: number }[];
}) {
  const chart = data.map((d) => ({
    label: d.label,
    nilai: d[dataKey],
    target,
  }));
  const adaData = chart.some((d) => d.nilai > 0);
  const gradientId = `makro-${dataKey}`;
  const Icon = IKON[dataKey];

  return (
    <div className="bg-white rounded-none border-2 border-slate-900 dark:border-slate-200 p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900 flex items-center gap-2">
          <Icon className="w-4 h-4 text-emerald-600" />
          Grafik {title} Harian
        </h2>
        <span className="text-xs text-slate-500 tabular-nums">
          Target {target} g
          {targetMin !== undefined && targetMax !== undefined
            ? ` (${targetMin}–${targetMax})`
            : ""}
        </span>
      </div>
      {!adaData ? (
        <p className="py-12 text-center text-sm text-slate-500">
          Belum ada data {title.toLowerCase()} pada rentang ini.
        </p>
      ) : (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chart}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-slate-200)" />
              <XAxis
                dataKey="label"
                tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                tickFormatter={(v: string) => v.split(" ").slice(0, 2).join(" ")}
              />
              <YAxis
                width={34}
                tick={{ fill: "var(--color-slate-500)", fontSize: 11 }}
                unit=" g"
              />
              <Tooltip
                formatter={(value, name) => [
                  `${value} g`,
                  name === "nilai" ? title : "Target",
                ]}
                contentStyle={{
                  fontSize: 12,
                  background: "var(--color-slate-100)",
                  color: "var(--color-slate-900)",
                  border: "1px solid var(--color-slate-300)",
                }}
                itemStyle={{ color: "var(--color-slate-900)" }}
                labelStyle={{ color: "var(--color-slate-500)" }}
              />
              <Area
                type="monotone"
                dataKey="nilai"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
              />
              <Line
                type="monotone"
                dataKey="target"
                stroke="var(--color-slate-500)"
                strokeDasharray="5 5"
                strokeWidth={1.5}
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
