import { JENIS_MAKAN_LABEL, type JenisMakan } from "./calc";

/** Batas harian per waktu makan; null = hanya rate limit global. */
export const BATAS_MAKAN: Record<JenisMakan, number | null> = {
  SARAPAN: 1,
  SIANG: 2,
  MALAM: 2,
  SNACK: null,
};

export const BATAS_OLAHRAGA = 3;
export const BATAS_TIDUR_PER_TIPE = 2;

export function pesanBatasMakan(jenis: JenisMakan): string {
  return `Batas harian ${JENIS_MAKAN_LABEL[jenis]} tercapai (maksimal ${BATAS_MAKAN[jenis]}x).`;
}

export function pesanBatasOlahraga(): string {
  return `Batas olahraga harian tercapai (maksimal ${BATAS_OLAHRAGA} aktivitas).`;
}

export function pesanBatasTidur(tipe: string): string {
  return `Batas tidur ${tipe === "SIANG" ? "siang" : "malam"} tercapai (maksimal ${BATAS_TIDUR_PER_TIPE}x per hari).`;
}
