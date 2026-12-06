import { addDays } from "./calc";

/** Senin dari minggu yang memuat tanggal tersebut. */
export function seninDariTanggal(tanggal: string): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Minggu
  const selisih = day === 0 ? -6 : 1 - day;
  return addDays(tanggal, selisih);
}

/** Tanggal terakhir pada bulan YYYY-MM. */
export function akhirBulan(tahunBulan: string): string {
  const [y, m] = tahunBulan.split("-").map(Number);
  const hariTerakhir = new Date(y, m, 0).getDate();
  return `${tahunBulan}-${String(hariTerakhir).padStart(2, "0")}`;
}

/** Bulan (YYYY-MM) dari sebuah Date/tanggal menurut zona waktu tertentu. */
export function bulanDari(date: Date | string, timeZone: string): string {
  const d = typeof date === "string" ? new Date(`${date}T00:00:00Z`) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(d);
  const tahun = parts.find((p) => p.type === "year")?.value;
  const bulan = parts.find((p) => p.type === "month")?.value;
  return `${tahun}-${bulan}`;
}

/** Daftar bulan dari `dari` sampai `sampai` (inklusif). */
export function daftarBulan(dari: string, sampai: string): string[] {
  const hasil: string[] = [];
  let [y, m] = dari.split("-").map(Number);
  const [sy, sm] = sampai.split("-").map(Number);
  while (y < sy || (y === sy && m <= sm)) {
    hasil.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return hasil;
}

export function labelBulan(tahunBulan: string): string {
  const [y, m] = tahunBulan.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });
}
