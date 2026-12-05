import { cookies } from "next/headers";
import { DEFAULT_TIMEZONE, getTodayString } from "./calc";
import { isTanggalWajar } from "./security";

export const TIMEZONE_COOKIE = "sehut_tz";

/**
 * Zona waktu user (dikirim browser lewat cookie). Untuk halaman yang
 * dirender server, karena server tidak tahu zona waktu pengunjung.
 */
export async function getUserTimeZone(): Promise<string> {
  const store = await cookies();
  const tz = store.get(TIMEZONE_COOKIE)?.value;
  if (tz && /^[A-Za-z0-9_+\-/]{1,64}$/.test(tz)) {
    try {
      // Pastikan IANA timezone yang valid
      new Intl.DateTimeFormat("en-CA", { timeZone: tz });
      return tz;
    } catch {
      // tidak valid, pakai default
    }
  }
  return DEFAULT_TIMEZONE;
}

export async function getUserToday(): Promise<string> {
  return getTodayString(await getUserTimeZone());
}

/** Validasi tanggal memakai zona waktu user (menolak tanggal masa depan). */
export async function isTanggalWajarUser(value: unknown): Promise<boolean> {
  return isTanggalWajar(value, await getUserTimeZone());
}
