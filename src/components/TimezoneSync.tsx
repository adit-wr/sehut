"use client";

import { useEffect } from "react";

/**
 * Menyimpan zona waktu browser ke cookie agar halaman yang dirender
 * server memakai waktu user, bukan waktu server.
 */
export function TimezoneSync() {
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        document.cookie = `sehut_tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
      }
    } catch {
      // abaikan bila browser tidak mendukung
    }
  }, []);
  return null;
}
