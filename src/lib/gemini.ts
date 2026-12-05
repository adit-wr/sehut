import { GoogleGenerativeAI } from "@google/generative-ai";

export interface GeminiFoodEstimate {
  nama: string;
  kaloriPer100g: number;
  proteinPer100g: number;
  karboPer100g: number;
  lemakPer100g: number;
  gramPerPorsi: number | null;
  gramPerButir: number | null;
  gramPerSdm: number | null;
  catatan?: string;
}

const SYSTEM_PROMPT = `Kamu adalah ahli gizi Indonesia yang membantu memperkirakan nilai nutrisi makanan per 100 gram.
Balas HANYA dengan JSON valid (tanpa markdown code block, tanpa penjelasan tambahan) sesuai format berikut:
{
  "nama": "Nama makanan yang rapi dalam Bahasa Indonesia",
  "kaloriPer100g": number,
  "proteinPer100g": number,
  "karboPer100g": number,
  "lemakPer100g": number,
  "gramPerPorsi": number | null,
  "gramPerButir": number | null,
  "gramPerSdm": number | null,
  "catatan": "Asumsi singkat (misal: matang, goreng, tanpa tulang)"
}
Aturan:
- Semua nilai nutrisi adalah per 100 gram makanan tersebut (dalam kondisi siap makan jika tidak disebutkan mentah).
- gramPerPorsi: perkiraan berat 1 porsi wajar di Indonesia dalam gram (atau null jika tidak relevan).
- gramPerButir: perkiraan berat 1 butir/buah/potong kecil jika relevan (misal telur/pisang/bakso), atau null.
- gramPerSdm: perkiraan berat 1 sendok makan jika relevan (misal nasi/selai/minyak/gula), atau null.
- Pastikan angka realistis dan positif (>= 0).`;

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
        { text: `Perkirakan nutrisi per 100g untuk makanan: "${query}"` },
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
        typeof parsed.kaloriPer100g !== "number"
      ) {
        throw new Error("Respons AI tidak sesuai format nutrisi");
      }

      return {
        nama: parsed.nama.trim(),
        kaloriPer100g: Math.max(0, Math.round(parsed.kaloriPer100g * 10) / 10),
        proteinPer100g: Math.max(
          0,
          Math.round((parsed.proteinPer100g ?? 0) * 10) / 10
        ),
        karboPer100g: Math.max(
          0,
          Math.round((parsed.karboPer100g ?? 0) * 10) / 10
        ),
        lemakPer100g: Math.max(
          0,
          Math.round((parsed.lemakPer100g ?? 0) * 10) / 10
        ),
        gramPerPorsi:
          typeof parsed.gramPerPorsi === "number" && parsed.gramPerPorsi > 0
            ? Math.round(parsed.gramPerPorsi)
            : null,
        gramPerButir:
          typeof parsed.gramPerButir === "number" && parsed.gramPerButir > 0
            ? Math.round(parsed.gramPerButir)
            : null,
        gramPerSdm:
          typeof parsed.gramPerSdm === "number" && parsed.gramPerSdm > 0
            ? Math.round(parsed.gramPerSdm)
            : null,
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
