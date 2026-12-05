import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { estimateFoodWithGemini } from "@/lib/gemini";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const query = String(body.query ?? "").trim();
    if (!query || query.length < 3) {
      return NextResponse.json(
        { error: "Deskripsi makanan minimal 3 karakter" },
        { status: 400 }
      );
    }
    const estimate = await estimateFoodWithGemini(query);
    return NextResponse.json({ estimate });
  } catch (err) {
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
