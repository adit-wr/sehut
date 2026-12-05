import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import { isTanggalWajarUser } from "@/lib/timezone";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const tanggal = searchParams.get("tanggal");
  if (!tanggal || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    return NextResponse.json(
      { error: "Tanggal tidak valid (YYYY-MM-DD)" },
      { status: 400 }
    );
  }

  const [log, profile] = await Promise.all([
    prisma.dailyLog.findUnique({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      include: {
        entries: { orderBy: { createdAt: "asc" } },
        sleeps: { orderBy: { mulai: "asc" } },
        activities: { orderBy: { createdAt: "asc" } },
        weighIn: true,
      },
    }),
    prisma.profile.findUnique({ where: { userId: user.id } }),
  ]);

  return NextResponse.json({ log, profile });
}

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "logs-save",
    limit: 60,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const tanggal = String(body.tanggal ?? "");
    if (!(await isTanggalWajarUser(tanggal))) {
      return NextResponse.json(
        { error: "Tanggal tidak valid atau di masa depan" },
        { status: 400 }
      );
    }
    // Field yang tidak dikirim tidak boleh menimpa data lama
    const isGym =
      typeof body.isGym === "boolean" ? body.isGym : undefined;
    const catatanWorkout =
      body.catatanWorkout === undefined
        ? undefined
        : cleanText(body.catatanWorkout, 500);
    const catatan =
      body.catatan === undefined ? undefined : cleanText(body.catatan, 500);

    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: { isGym, catatanWorkout, catatan },
      create: {
        userId: user.id,
        tanggal,
        isGym: isGym ?? false,
        catatanWorkout: catatanWorkout ?? null,
        catatan: catatan ?? null,
      },
      include: { entries: true, sleeps: true, activities: true, weighIn: true },
    });

    // Berat badan kini independen dari gym (tidak dihapus saat gym dimatikan)

    return NextResponse.json({ log });
  } catch (err) {
    console.error("Log harian error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan log" },
      { status: 500 }
    );
  }
}
