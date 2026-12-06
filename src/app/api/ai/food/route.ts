import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { consumeRateLimit, getCooldown, setCooldown } from "@/lib/security";
import { estimateFoodWithGemini, BukanAsupanError } from "@/lib/gemini";
import { cleanText } from "@/lib/security";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const guardError = await guardMutation(req, {
    key: "ai-food",
    limit: 15,
    windowMs: 60 * 1000,
    perUser: user.id,
  });
  if (guardError) return guardError;

  // Cooldown 10 menit setelah input di luar konteks
  const COOLDOWN_MS = 10 * 60 * 1000;
  const sisaCooldown = await getCooldown(`ai-konteks:${user.id}`, COOLDOWN_MS);
  if (sisaCooldown > 0) {
    return NextResponse.json(
      {
        error: `Input di luar konteks gizi sebelumnya. Tunggu ${Math.ceil(
          sisaCooldown / 60
        )} menit sebelum memakai AI lagi.`,
      },
      { status: 429, headers: { "Retry-After": String(sisaCooldown) } }
    );
  }

  // Kuota harian per user (mengendalikan biaya API)
  const kuota = await consumeRateLimit(`ai:day:${user.id}`, 40, 24 * 60 * 60 * 1000);
  if (!kuota.allowed) {
    return NextResponse.json(
      { error: "Kuota hitung AI hari ini habis. Coba lagi besok." },
      { status: 429, headers: { "Retry-After": String(kuota.retryAfter) } }
    );
  }

  try {
    const body = await req.json();
    const query = cleanText(body.query, 200) ?? "";
    if (!query || query.length < 3) {
      return NextResponse.json(
        { error: "Deskripsi makanan minimal 3 karakter" },
        { status: 400 }
      );
    }
    const estimate = await estimateFoodWithGemini(query);
    return NextResponse.json({ estimate });
  } catch (err) {
    if (err instanceof BukanAsupanError) {
      await setCooldown(`ai-konteks:${user.id}`, 10 * 60 * 1000);
      return NextResponse.json(
        {
          error: `${err.message} AI dijeda 10 menit karena input di luar konteks.`,
        },
        { status: 400 }
      );
    }
    console.error("Gemini estimate error:", err);
    return NextResponse.json(
      { error: "Gagal menghitung gizi dengan AI. Coba lagi sebentar." },
      { status: 500 }
    );
  }
}
