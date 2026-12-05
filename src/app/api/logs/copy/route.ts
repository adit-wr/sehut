import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isTanggalWajarUser } from "@/lib/timezone";
import { guardMutation } from "@/lib/api-guard";
import { addDays } from "@/lib/calc";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "logs-copy",
    limit: 20,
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
    const sumberTanggal = addDays(tanggal, -1);

    const sumber = await prisma.dailyLog.findUnique({
      where: {
        userId_tanggal: { userId: user.id, tanggal: sumberTanggal },
      },
      include: { entries: true },
    });

    if (!sumber || sumber.entries.length === 0) {
      return NextResponse.json(
        { error: `Tidak ada entri makanan pada ${sumberTanggal}` },
        { status: 404 }
      );
    }

    const target = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    await prisma.foodEntry.createMany({
      data: sumber.entries.map((e) => ({
        dailyLogId: target.id,
        jenisMakan: e.jenisMakan,
        namaSnapshot: e.namaSnapshot,
        jumlah: e.jumlah,
        satuan: e.satuan,
        gramDihitung: e.gramDihitung,
        kalori: e.kalori,
        protein: e.protein,
        karbo: e.karbo,
        lemak: e.lemak,
      })),
    });

    return NextResponse.json({ copied: sumber.entries.length });
  } catch (err) {
    console.error("Copy log error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyalin log" },
      { status: 500 }
    );
  }
}
