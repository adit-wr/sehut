"use client";

// Throttle ringan untuk aksi tambah/ubah: maksimal 1 request tiap 2 detik.
// Disimpan di level modul agar tetap berlaku walau dialog ditutup-buka.
const terakhir = new Map<string, number>();

export function bolehKirim(key: string, intervalMs = 2000): boolean {
  const now = Date.now();
  const last = terakhir.get(key) ?? 0;
  if (now - last < intervalMs) {
    return false;
  }
  terakhir.set(key, now);
  return true;
}
