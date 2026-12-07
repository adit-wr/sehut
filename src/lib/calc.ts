export type JenisKelamin = "L" | "P";
export type AktivitasLevel =
  | "JARANG_DUDUK"
  | "JARANG_FISIK"
  | "LATIHAN_1X"
  | "LATIHAN_2X"
  | "LATIHAN_3X"
  | "LATIHAN_4X"
  | "LATIHAN_5X"
  | "LATIHAN_6X"
  | "LATIHAN_7X"
  | "INTENS_FISIK";

/** Level lama -> level baru (konversi ke nilai MAKSIMAL rentang lama). */
export const AKTIVITAS_LEGACY_MAP: Record<string, AktivitasLevel> = {
  SEDENTARY: "JARANG_DUDUK",
  LIGHT: "LATIHAN_3X", // 1-3x -> maksimal 3x
  MODERATE: "LATIHAN_5X", // 3-5x -> maksimal 5x
  ACTIVE: "LATIHAN_7X", // 6-7x -> maksimal 7x
  VERY_ACTIVE: "INTENS_FISIK",
};

export function normalizeAktivitasLevel(value: unknown): AktivitasLevel {
  const key = String(value ?? "");
  if (key in AKTIVITAS_LEGACY_MAP) return AKTIVITAS_LEGACY_MAP[key];
  if (key in AKTIVITAS_MULTIPLIER) return key as AktivitasLevel;
  return "LATIHAN_4X";
}
export type GoalType = "BULKING" | "MAINTAIN" | "REKOMPOSISI" | "CUTTING";
export type SatuanAsupan = "GRAM" | "PORSI" | "BUTIR" | "SDM";
export type JenisMakan = "SARAPAN" | "SIANG" | "MALAM" | "SNACK";

export const AKTIVITAS_MULTIPLIER: Record<AktivitasLevel, number> = {
  JARANG_DUDUK: 1.2,
  JARANG_FISIK: 1.55,
  LATIHAN_1X: 1.3,
  LATIHAN_2X: 1.375,
  LATIHAN_3X: 1.45,
  LATIHAN_4X: 1.55,
  LATIHAN_5X: 1.65,
  LATIHAN_6X: 1.725,
  LATIHAN_7X: 1.8,
  INTENS_FISIK: 1.9,
};

/**
 * Target olahraga mingguan berdasarkan level aktivitas yang dipilih user.
 * Dipakai untuk pengingat bila aktivitas minggu ini masih kurang.
 */
export const AKTIVITAS_TARGET: Record<
  AktivitasLevel,
  { sesi: number; menit: number }
> = {
  JARANG_DUDUK: { sesi: 0, menit: 0 },
  JARANG_FISIK: { sesi: 0, menit: 0 },
  LATIHAN_1X: { sesi: 1, menit: 60 },
  LATIHAN_2X: { sesi: 2, menit: 120 },
  LATIHAN_3X: { sesi: 3, menit: 180 },
  LATIHAN_4X: { sesi: 4, menit: 240 },
  LATIHAN_5X: { sesi: 5, menit: 300 },
  LATIHAN_6X: { sesi: 6, menit: 360 },
  LATIHAN_7X: { sesi: 7, menit: 420 },
  INTENS_FISIK: { sesi: 7, menit: 450 },
};

export const AKTIVITAS_LABEL: Record<AktivitasLevel, string> = {
  JARANG_DUDUK: "Sangat jarang olahraga (kerja duduk)",
  JARANG_FISIK: "Sangat jarang olahraga (kerja fisik)",
  LATIHAN_1X: "Olahraga 1x seminggu",
  LATIHAN_2X: "Olahraga 2x seminggu",
  LATIHAN_3X: "Olahraga 3x seminggu",
  LATIHAN_4X: "Olahraga 4x seminggu",
  LATIHAN_5X: "Olahraga 5x seminggu",
  LATIHAN_6X: "Olahraga 6x seminggu",
  LATIHAN_7X: "Olahraga 7x seminggu",
  INTENS_FISIK: "Olahraga intens dan kerja fisik",
};

export const GOAL_LABEL: Record<GoalType, string> = {
  BULKING: "Bulking (Naikkan Massa Otot / BB)",
  MAINTAIN: "Maintenance (Mempertahankan BB)",
  REKOMPOSISI: "Maintenance (Naikkan Massa Otot & Turunkan Lemak)",
  CUTTING: "Cutting (Turunkan Lemak / BB)",
};

// Hanya sebagai petunjuk/placeholder, bukan diterapkan otomatis.
export const GOAL_DEFAULT_SURPLUS: Record<GoalType, number> = {
  BULKING: 300,
  MAINTAIN: 0,
  REKOMPOSISI: 0,
  CUTTING: -300,
};

export const JENIS_MAKAN_LABEL: Record<JenisMakan, string> = {
  SARAPAN: "Sarapan",
  SIANG: "Makan Siang",
  MALAM: "Makan Malam",
  SNACK: "Camilan / Snack",
};

export const SATUAN_LABEL: Record<SatuanAsupan, string> = {
  GRAM: "gram",
  PORSI: "porsi",
  BUTIR: "butir",
  SDM: "sdm",
};

export function hitungTargetNutrisi(params: {
  tinggiCm: number;
  bbKg: number;
  umur: number;
  jenisKelamin: JenisKelamin;
  aktivitasLevel: AktivitasLevel;
  goal: GoalType;
  surplusKkal?: number;
}) {
  const { tinggiCm, bbKg, umur, jenisKelamin, aktivitasLevel, goal } = params;
  // Mifflin-St Jeor
  const s = jenisKelamin === "L" ? 5 : -161;
  const bmr = 10 * bbKg + 6.25 * tinggiCm - 5 * umur + s;
  const multiplier =
    AKTIVITAS_MULTIPLIER[normalizeAktivitasLevel(aktivitasLevel)] ?? 1.55;
  const tdee = Math.round(bmr * multiplier);

  const surplus =
    typeof params.surplusKkal === "number"
      ? params.surplusKkal
      : GOAL_DEFAULT_SURPLUS[goal] ?? 300;

  const targetKalori = Math.max(1200, Math.round(tdee + surplus));

  // Rentang makro; target = titik tengah minimal & maksimal
  const proteinMinPerKg = goal === "MAINTAIN" ? 1.4 : 1.6;
  const proteinMaxPerKg = goal === "REKOMPOSISI" ? 2.4 : 2.2;
  const proteinMinG = Math.round(bbKg * proteinMinPerKg);
  const proteinMaxG = Math.round(bbKg * proteinMaxPerKg);
  const targetProteinG = Math.round((proteinMinG + proteinMaxG) / 2);

  // Lemak 20–30% kalori (9 kkal/g)
  const lemakMinG = Math.round((targetKalori * 0.2) / 9);
  const lemakMaxG = Math.round((targetKalori * 0.3) / 9);
  const targetLemakG = Math.round((lemakMinG + lemakMaxG) / 2);

  // Karbo menyesuaikan sisa kalori (4 kkal/g)
  const karboMinG = Math.max(
    0,
    Math.round((targetKalori - proteinMaxG * 4 - lemakMaxG * 9) / 4)
  );
  const karboMaxG = Math.max(
    0,
    Math.round((targetKalori - proteinMinG * 4 - lemakMinG * 9) / 4)
  );
  const targetKarboG = Math.max(50, Math.round((karboMinG + karboMaxG) / 2));

  return {
    bmr: Math.round(bmr),
    tdee,
    surplus,
    targetKalori,
    targetProteinG,
    targetKarboG,
    targetLemakG,
    proteinMinG,
    proteinMaxG,
    karboMinG,
    karboMaxG,
    lemakMinG,
    lemakMaxG,
  };
}

/** Perkiraan MET (intensitas energi) per jenis olahraga pada intensitas sedang. */
const MET_AKTIVITAS: Record<string, number> = {
  gym: 5,
  "latihan beban": 5,
  lari: 9,
  "jalan cepat": 4,
  badminton: 5.5,
  voli: 4,
  "sepak bola": 7,
  futsal: 7,
  basket: 6.5,
  renang: 8,
  bersepeda: 7,
  tenis: 7,
  "tenis meja": 4,
  yoga: 3,
  pilates: 3,
  hiit: 8,
  senam: 5,
  mendaki: 6,
  tinju: 9,
  "muay thai": 10,
  karate: 8,
  panahan: 3,
  golf: 4,
  skateboard: 6,
  dansa: 5,
};

/**
 * Estimasi kalori terbakar: MET × berat badan (kg) × durasi (jam),
 * disesuaikan dengan intensitas yang dipilih.
 */
export function hitungKaloriTerbakar(params: {
  nama: string;
  intensitas: string;
  durasiMenit: number;
  bbKg: number;
}): number {
  const { nama, intensitas, durasiMenit, bbKg } = params;
  if (!Number.isFinite(durasiMenit) || durasiMenit <= 0 || bbKg <= 0) return 0;
  const key = nama.trim().toLowerCase();
  const metDasar = MET_AKTIVITAS[key] ?? 6;
  const faktor =
    intensitas === "RINGAN" ? 0.8 : intensitas === "BERAT" ? 1.2 : 1;
  return Math.round(metDasar * faktor * bbKg * (durasiMenit / 60));
}

const AI_TAG = /^\[\[AI:(\d+(?:\.\d+)?)\]\]\s*/;

/** Pisahkan estimasi kalori AI (disimpan sebagai tag di catatan) dari catatan user. */
export function parseCatatanAktivitas(catatan: string | null): {
  kaloriAi: number | null;
  catatan: string | null;
} {
  if (!catatan) return { kaloriAi: null, catatan: null };
  const match = catatan.match(AI_TAG);
  if (!match) return { kaloriAi: null, catatan };
  const sisa = catatan.replace(AI_TAG, "").trim();
  return {
    kaloriAi: Number(match[1]),
    catatan: sisa.length ? sisa : null,
  };
}

export function encodeCatatanAktivitas(
  kaloriAi: number | null,
  catatan: string
): string {
  const bersih = catatan.trim();
  return kaloriAi !== null
    ? `[[AI:${Math.round(kaloriAi)}]] ${bersih}`.trim()
    : bersih;
}

export function konversiKeGram(params: {
  jumlah: number;
  satuan: SatuanAsupan;
  gramPerPorsi?: number | null;
  gramPerButir?: number | null;
  gramPerSdm?: number | null;
}): { gram: number | null; error?: string } {
  const { jumlah, satuan, gramPerPorsi, gramPerButir, gramPerSdm } = params;
  if (!Number.isFinite(jumlah) || jumlah <= 0) {
    return { gram: null, error: "Jumlah harus lebih dari 0" };
  }

  switch (satuan) {
    case "GRAM":
      return { gram: Math.round(jumlah * 10) / 10 };
    case "PORSI":
      if (!gramPerPorsi || gramPerPorsi <= 0) {
        return {
          gram: null,
          error: "Asupan ini belum punya konversi gram per porsi",
        };
      }
      return { gram: Math.round(jumlah * gramPerPorsi * 10) / 10 };
    case "BUTIR":
      if (!gramPerButir || gramPerButir <= 0) {
        return {
          gram: null,
          error: "Asupan ini belum punya konversi gram per butir",
        };
      }
      return { gram: Math.round(jumlah * gramPerButir * 10) / 10 };
    case "SDM":
      if (!gramPerSdm || gramPerSdm <= 0) {
        return {
          gram: null,
          error: "Asupan ini belum punya konversi gram per sdm",
        };
      }
      return { gram: Math.round(jumlah * gramPerSdm * 10) / 10 };
  }
}

export function hitungNutrisiDariGram(params: {
  gram: number;
  kaloriPer100g: number;
  proteinPer100g: number;
  karboPer100g: number;
  lemakPer100g: number;
}) {
  const faktor = params.gram / 100;
  return {
    kalori: Math.round(faktor * params.kaloriPer100g * 10) / 10,
    protein: Math.round(faktor * params.proteinPer100g * 10) / 10,
    karbo: Math.round(faktor * params.karboPer100g * 10) / 10,
    lemak: Math.round(faktor * params.lemakPer100g * 10) / 10,
  };
}

export function hitungUmur(tanggalLahir: string, today: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggalLahir)) return null;
  const [y, m, d] = tanggalLahir.split("-").map(Number);
  const lahir = new Date(y, m - 1, d);
  if (
    lahir.getFullYear() !== y ||
    lahir.getMonth() !== m - 1 ||
    lahir.getDate() !== d
  ) {
    return null;
  }
  let umur = today.getFullYear() - y;
  const belumUlangTahun =
    today.getMonth() < m - 1 ||
    (today.getMonth() === m - 1 && today.getDate() < d);
  if (belumUlangTahun) umur -= 1;
  return umur >= 0 && umur <= 120 ? umur : null;
}

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

/**
 * Tanggal hari ini (YYYY-MM-DD).
 * - Tanpa argumen: memakai zona waktu perangkat (browser = waktu user,
 *   server = waktu server).
 * - Dengan timeZone: memakai zona waktu tersebut (mis. dari cookie user).
 */
export function getTodayString(timeZone?: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    ...(timeZone ? { timeZone } : {}),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Tanggal terbaru yang masih mungkin "hari ini" di mana pun di bumi
 * (UTC+14), dipakai agar validasi tidak menolak tanggal lokal user.
 */
export function getLatestValidDate(): string {
  return getTodayString("Pacific/Kiritimati");
}

export function getNowLocalString(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const [y1, m1, d1] = fromDateStr.split("-").map(Number);
  const [y2, m2, d2] = toDateStr.split("-").map(Number);
  const dt1 = new Date(y1, m1 - 1, d1);
  const dt2 = new Date(y2, m2 - 1, d2);
  return Math.round((dt2.getTime() - dt1.getTime()) / (1000 * 60 * 60 * 24));
}

const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function hitungDurasiTidur(mulai: string, bangun: string): number | null {
  if (!DATETIME_LOCAL_RE.test(mulai) || !DATETIME_LOCAL_RE.test(bangun)) {
    return null;
  }
  const start = new Date(`${mulai}:00`).getTime();
  const end = new Date(`${bangun}:00`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const menit = Math.round((end - start) / 60000);
  if (menit <= 0 || menit > 24 * 60) return null;
  return menit;
}

export function formatDurasi(menit: number): string {
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  if (jam === 0) return `${sisa} mnt`;
  return sisa === 0 ? `${jam} jam` : `${jam} jam ${sisa} mnt`;
}

export function formatTanggalIndo(dateStr: string): string {  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
