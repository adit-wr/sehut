"use client";

import { useEffect, useState } from "react";

/** Hitung mundur mm:ss, hilang saat habis. */
export function Countdown({ until }: { until: number }) {
  const [left, setLeft] = useState(() =>
    Math.max(0, Math.ceil((until - Date.now()) / 1000))
  );

  useEffect(() => {
    const id = setInterval(() => {
      setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(id);
  }, [until]);

  if (left <= 0) return null;
  const menit = Math.floor(left / 60);
  const detik = left % 60;
  return (
    <span className="tabular-nums font-bold">
      {menit}:{String(detik).padStart(2, "0")}
    </span>
  );
}
