"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Memuat ulang data halaman admin secara berkala agar aktivitas user
 * (log, login, status online) ikut terbarui tanpa reload manual.
 */
export function AutoRefresh({ intervalMs = 20000 }: { intervalMs?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        router.refresh();
      }
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);

  return null;
}
