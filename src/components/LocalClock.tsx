"use client";

import { useEffect, useState } from "react";

const ZONA: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

interface ClockState {
  now: Date;
  tz: string;
  kota: string | null;
}

/**
 * Jam realtime mengikuti perangkat. Nama kota diambil dari GPS (reverse
 * geocode) bila diizinkan; jika tidak, dari zona waktu perangkat.
 */
export function LocalClock() {
  const [clock, setClock] = useState<ClockState | null>(null);

  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active) return;
      setClock((prev) => {
        const tz =
          Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        return { now: new Date(), tz, kota: prev?.kota ?? null };
      });
    };
    const awal = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);

    // Ambil kota dari lokasi GPS (hanya sekali)
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const { latitude, longitude } = pos.coords;
            const res = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=id`
            );
            if (!res.ok) return;
            const data = await res.json();
            const kota: string | undefined =
              data.city || data.locality || data.principalSubdivision;
            if (active && kota) {
              setClock((prev) => (prev ? { ...prev, kota } : prev));
            }
          } catch {
            // jatuh ke nama dari zona waktu
          }
        },
        () => {
          // izin ditolak: tetap pakai zona waktu
        },
        { maximumAge: 10 * 60 * 1000, timeout: 8000 }
      );
    }

    return () => {
      active = false;
      clearTimeout(awal);
      clearInterval(id);
    };
  }, []);

  if (!clock) {
    return (
      <div className="mb-8 border border-slate-300 dark:border-slate-200 px-3 py-2">
        <p className="text-sm font-black text-slate-400 tabular-nums">--.--.--</p>
      </div>
    );
  }

  const { now, tz, kota } = clock;
  const namaKota =
    kota ?? (tz.split("/").pop() ?? "Lokal").replace(/_/g, " ");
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
      <p className="text-sm font-black uppercase tracking-tight text-slate-900 tabular-nums">
        {namaKota} {jam}{" "}
        <span className="text-emerald-600">{zona}</span>
      </p>
      <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
        {tanggal}
      </p>
    </div>
  );
}
