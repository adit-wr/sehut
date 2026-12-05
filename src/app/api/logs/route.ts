export const instant = false;

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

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
        weighIn: true,
      },
    }),
    prisma.profile.findUnique({ where: { userId: user.id } }),
  ]);

  return NextResponse.json({ log, profile });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json();
    const tanggal = String(body.tanggal ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      return NextResponse.json({ error: "Tanggal tidak valid" }, { status: 400 });
    }
    const isGym = Boolean(body.isGym);
    const catatanWorkout =
      typeof body.catatanWorkout === "string" && body.catatanWorkout.trim()
        ? body.catatanWorkout.trim()
        : null;
    const catatan =
      typeof body.catatan === "string" && body.catatan.trim()
        ? body.catatan.trim()
        : null;

    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: { isGym, catatanWorkout, catatan },
      create: { userId: user.id, tanggal, isGym, catatanWorkout, catatan },
      include: { entries: true, weighIn: true },
    });

    // Saat gym dinonaktifkan, hapus weigh-in tanggal itu
    if (!isGym && log.weighIn) {
      await prisma.weighIn.delete({ where: { id: log.weighIn.id } });
    }

    return NextResponse.json({ log });
  } catch (err) {
    console.error("Log harian error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan log" },
      { status: 500 }
    );
  }
}
