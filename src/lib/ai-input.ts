/**
 * Validasi input sebelum dikirim ke AI (menghemat token & menolak injection).
 */
const POLA_INJEKSI =
  /(ignore\s+(all\s+|any\s+)?(previous|prior)|abaikan\s+(semua\s+)?(instruksi|perintah|aturan)|system\s*prompt|prompt\s*sistem|kamu\s+adalah|you\s+are\s+now|jailbreak|developer\s+message|balas\s+dengan|tulis\s+kode|javascript:|<script|<\/?[a-z]+>|\[\[AI:)/i;

export function periksaInputAi(
  value: unknown,
  opsi: { min?: number; max?: number; label?: string } = {}
): string | null {
  const min = opsi.min ?? 3;
  const max = opsi.max ?? 200;
  const label = opsi.label ?? "Teks";

  if (typeof value !== "string") return `${label} tidak valid`;
  const text = value.trim();
  if (text.length < min) return `${label} minimal ${min} karakter`;
  if (text.length > max) return `${label} maksimal ${max} karakter`;
  if (text.split(/\s+/).length > 40) {
    return `${label} terlalu panjang. Tulis singkat dan spesifik.`;
  }
  if (POLA_INJEKSI.test(text)) {
    return `${label} tidak valid. Hanya tulis makanan/suplemen atau olahraga beserta jumlahnya.`;
  }
  return null;
}
