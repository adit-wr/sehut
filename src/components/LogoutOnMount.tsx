"use client";

import { useEffect } from "react";

/**
 * Setiap kali halaman login/register dimuat, sesi login sebelumnya dihapus.
 */
export function LogoutOnMount() {
  useEffect(() => {
    fetch("/api/auth/logout", { method: "POST" }).catch(() => {
      // abaikan; cookie tetap akan kedaluwarsa sendiri
    });
  }, []);
  return null;
}
