import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { estimateFoodWithGemini, BukanMakananError } from "@/lib/gemini";
import { cleanText } from "@/lib/security";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "ai-food",
    limit: 15,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    if (err instanceof BukanMakananError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("Gemini estimate error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Gagal mengestimasi nutrisi dengan Gemini",
      },
      { status: 500 }
    );
  }
}
