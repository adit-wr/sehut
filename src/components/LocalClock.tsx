"use client";

import { useEffect, useState } from "react";

const ZONA: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

/**
 * Jam realtime mengikuti zona waktu perangkat. Dirender hanya di client
 * agar tidak terjadi hydration mismatch.
 */
export function LocalClock() {
  const [clock, setClock] = useState<{ now: Date; tz: string } | null>(null);

  useEffect(() => {
    const tick = () => {
      setClock({
        now: new Date(),
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      });
    };
    const awal = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(awal);
      clearInterval(id);
    };
  }, []);

  if (!clock) {
    return (
      <div className="mb-8 border border-slate-300 dark:border-slate-200 px-3 py-2">
        <p className="text-[10px] uppercase tracking-[0.18em] text-slate-400">
          Waktu lokal
        </p>
        <p className="text-sm font-black text-slate-400 tabular-nums">
          --.--.--
        </p>
      </div>
    );
  }

  const { now, tz } = clock;
  const kota = (tz.split("/").pop() ?? "Lokal").replace(/_/g, " ");
  const zona =
    ZONA[tz] ??
    new Intl.DateTimeFormat("id-ID", { timeZone: tz, timeZoneName: "short" })
      .formatToParts(now)
      .find((p) => p.type === "timeZoneName")?.value ??
    "";
  const jam = new Intl.DateTimeFormat("id-ID", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  })
    .format(now)
    .replace(/:/g, ".");
  const tanggal = new Intl.DateTimeFormat("id-ID", {
    timeZone: tz,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  return (
    <div className="mb-8 border border-slate-300 dark:border-slate-200 px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
        Waktu lokal
      </p>
      <p className="text-sm font-black uppercase tracking-tight text-slate-900 tabular-nums">
        {kota} {jam}{" "}
        <span className="text-emerald-600">{zona}</span>
      </p>
      <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
        {tanggal}
      </p>
    </div>
  );
}
