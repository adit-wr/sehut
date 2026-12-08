export const maxDuration = 60;

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText, consumeRateLimit, getCooldown, setCooldown } from "@/lib/security";
import { periksaInputAi } from "@/lib/ai-input";
import { estimateActivityWithGemini, BukanOlahragaError } from "@/lib/gemini";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const guardError = await guardMutation(req, {
    key: "ai-activity",
    limit: 10,
    windowMs: 60 * 1000,
    perUser: user.id,
  });
  if (guardError) return guardError;

  const COOLDOWN_MS = 10 * 60 * 1000;
  const sisaCooldown = await getCooldown(`ai-konteks:${user.id}`, COOLDOWN_MS);
  if (sisaCooldown > 0) {
    return NextResponse.json(
      {
        error: `Input di luar konteks sebelumnya. Tunggu ${Math.ceil(
          sisaCooldown / 60
        )} menit sebelum memakai AI lagi.`,
      },
      { status: 429, headers: { "Retry-After": String(sisaCooldown) } }
    );
  }

  // Kuota harian AI dipakai bersama dengan estimasi makanan
  const kuota = await consumeRateLimit(`ai:day:${user.id}`, 30, 24 * 60 * 60 * 1000);
  if (!kuota.allowed) {
    return NextResponse.json(
      { error: "Kuota hitung AI hari ini habis. Coba lagi besok." },
      { status: 429, headers: { "Retry-After": String(kuota.retryAfter) } }
    );
  }

  try {
    const body = await req.json();
    const nama = cleanText(body.nama, 60);
    const detail = cleanText(body.detail, 300) ?? "";
    const intensitas = ["RINGAN", "SEDANG", "BERAT"].includes(
      String(body.intensitas)
    )
      ? String(body.intensitas)
      : "SEDANG";
    const durasiMenit = Number(body.durasiMenit);

    if (!nama) {
      return NextResponse.json({ error: "Nama olahraga wajib diisi" }, { status: 400 });
    }
    if (!Number.isFinite(durasiMenit) || durasiMenit < 1 || durasiMenit > 600) {
      return NextResponse.json(
        { error: "Durasi olahraga harus 1–600 menit" },
        { status: 400 }
      );
    }
    if (nama.trim().toLowerCase() === "gym" && detail.length < 3) {
      return NextResponse.json(
        { error: "Isi gerakan yang dilakukan hari ini (mis. pull day, bench press)" },
        { status: 400 }
      );
    }
    const masalahDetail = detail
      ? periksaInputAi(detail, { min: 3, label: "Detail olahraga" })
      : null;
    if (masalahDetail) {
      return NextResponse.json({ error: masalahDetail }, { status: 400 });
    }

    // Maksimal 1 permintaan AI tiap 2 detik
    const burst = await consumeRateLimit(`ai:burst:${user.id}`, 1, 2000);
    if (!burst.allowed) {
      return NextResponse.json(
        { error: "Tunggu sebentar sebelum menghitung lagi." },
        { status: 429, headers: { "Retry-After": String(burst.retryAfter) } }
      );
    }

    const [profile, latestWeighIn] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id } }),
      prisma.weighIn.findFirst({
        where: { userId: user.id },
        orderBy: { tanggal: "desc" },
      }),
    ]);
    const bbKg = latestWeighIn?.bbKg ?? profile?.bbAwalKg;
    if (!bbKg) {
      return NextResponse.json(
        { error: "Isi profil (berat badan) terlebih dahulu" },
        { status: 400 }
      );
    }

    const estimate = await estimateActivityWithGemini({
      nama,
      durasiMenit,
      intensitas,
      detail,
      bbKg,
    });
    return NextResponse.json({ estimate });
  } catch (err) {
    if (err instanceof BukanOlahragaError) {
      await setCooldown(`ai-konteks:${user.id}`, 10 * 60 * 1000);
      return NextResponse.json(
        {
          error: `${err.message} AI dijeda 10 menit karena input di luar konteks.`,
        },
        { status: 400 }
      );
    }
    console.error("Gemini activity error:", err);
    return NextResponse.json(
      { error: "Gagal menghitung kalori olahraga. Coba lagi sebentar." },
      { status: 500 }
    );
  }
}
