import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isTanggalWajarUser } from "@/lib/timezone";
import { consumeRateLimit } from "@/lib/security";
import { BATAS_MAKAN } from "@/lib/limits";
import type { JenisMakan } from "@/lib/calc";
import { guardMutation } from "@/lib/api-guard";
import { addDays } from "@/lib/calc";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "logs-copy",
    limit: 10,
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
    // Hanya sekali per hari
    const sekali = await consumeRateLimit(
      `copy:${user.id}:${tanggal}`,
      1,
      24 * 60 * 60 * 1000
    );
    if (!sekali.allowed) {
      return NextResponse.json(
        { error: "Salin kemarin hanya bisa sekali per hari." },
        { status: 409 }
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
        { error: `Tidak ada entri asupan pada ${sumberTanggal}` },
        { status: 404 }
      );
    }

    const target = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    const existing = await prisma.foodEntry.findMany({
      where: { dailyLogId: target.id },
    });
    const signature = (e: {
      jenisMakan: string;
      namaSnapshot: string;
      jumlah: number;
      satuan: string;
      kalori: number;
      protein: number;
      karbo: number;
      lemak: number;
    }) =>
      [e.jenisMakan, e.namaSnapshot, e.jumlah, e.satuan, e.kalori, e.protein, e.karbo, e.lemak].join("|");
    const sudahAda = new Set(existing.map(signature));

    // Batas harian per waktu makan juga berlaku saat menyalin
    const jumlahPerJenis = new Map<string, number>();
    for (const e of existing) {
      jumlahPerJenis.set(e.jenisMakan, (jumlahPerJenis.get(e.jenisMakan) ?? 0) + 1);
    }
    const unik = sumber.entries.filter((e) => {
      if (sudahAda.has(signature(e))) return false;
      const batas = BATAS_MAKAN[e.jenisMakan as JenisMakan];
      if (batas === null) return true;
      const sekarang = jumlahPerJenis.get(e.jenisMakan) ?? 0;
      if (sekarang >= batas) return false;
      jumlahPerJenis.set(e.jenisMakan, sekarang + 1);
      return true;
    });

    if (unik.length === 0) {
      return NextResponse.json({ copied: 0 });
    }

    await prisma.foodEntry.createMany({
      data: unik.map((e) => ({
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

    return NextResponse.json({ copied: unik.length });
  } catch (err) {
    console.error("Copy log error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyalin log" },
      { status: 500 }
    );
  }
}
