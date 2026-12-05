import { GoogleGenerativeAI } from "@google/generative-ai";

export interface GeminiFoodEstimate {
  nama: string;
  kalori: number;
  protein: number;
  karbo: number;
  lemak: number;
  catatan?: string;
}

const SYSTEM_PROMPT = `Kamu adalah ahli gizi Indonesia yang membantu menghitung total kalori dan makro dari makanan yang disebutkan pengguna.
Pengguna akan menyebutkan makanan beserta jumlahnya (contoh: "nasi 750 gram 2 butir telur dan 1 indomie cabe ijo").
Hitung TOTAL gizi untuk SELURUH makanan yang disebutkan (bukan per 100 gram), dengan porsi/berat yang wajar bila jumlah tidak disebut.
Balas HANYA dengan JSON valid (tanpa markdown code block, tanpa penjelasan tambahan) sesuai format:
{
  "nama": "ringkasan singkat makanan (maks 60 karakter)",
  "kalori": number,
  "protein": number,
  "karbo": number,
  "lemak": number,
  "catatan": "asumsi singkat (misal: nasi 750g matang, 2 telur rebus, 1 bungkus indomie)"
}
Aturan:
- Semua angka adalah total untuk seluruh makanan, bukan per 100 gram.
- Angka harus realistis dan >= 0.
- nama harus ringkas dan jelas.`;

export async function estimateFoodWithGemini(
  query: string
): Promise<GeminiFoodEstimate> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum dikonfigurasi di .env");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const preferredModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const modelsToTry = Array.from(
    new Set([
      preferredModel,
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-flash-latest",
      "gemini-pro-latest",
      "gemini-2.5-flash",
    ])
  );

  let lastError: unknown = null;

  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      });

      const result = await model.generateContent([
        { text: SYSTEM_PROMPT },
        { text: `Hitung total gizi untuk: "${query}"` },
      ]);

      const raw = result.response.text().trim();
      const cleaned = raw
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned) as Partial<GeminiFoodEstimate>;

      if (
        typeof parsed.nama !== "string" ||
        typeof parsed.kalori !== "number"
      ) {
        throw new Error("Respons AI tidak sesuai format nutrisi");
      }

      const clamp = (value: unknown) =>
        Math.max(0, Math.round((Number(value) || 0) * 10) / 10);

      return {
        nama: parsed.nama.trim().slice(0, 80),
        kalori: clamp(parsed.kalori),
        protein: clamp(parsed.protein),
        karbo: clamp(parsed.karbo),
        lemak: clamp(parsed.lemak),
        catatan: typeof parsed.catatan === "string" ? parsed.catatan : undefined,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    lastError instanceof Error
      ? `Gagal estimasi dengan Gemini: ${lastError.message}`
      : "Gagal estimasi dengan Gemini"
  );
}
