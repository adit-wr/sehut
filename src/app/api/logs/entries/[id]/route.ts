import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import { BATAS_MAKAN, pesanBatasMakan } from "@/lib/limits";
import type { JenisMakan } from "@/lib/calc";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "entries-edit",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const existing = await prisma.foodEntry.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!existing || existing.dailyLog.userId !== user.id) {
      return NextResponse.json({ error: "Entri tidak ditemukan" }, { status: 404 });
    }

    const body = await req.json();
    const namaSnapshot = cleanText(body.namaSnapshot, 200) ?? existing.namaSnapshot;
    const jenisMakan = String(body.jenisMakan ?? existing.jenisMakan);
    if (!["SARAPAN", "SIANG", "MALAM", "SNACK"].includes(jenisMakan)) {
      return NextResponse.json(
        { error: "Jenis makan tidak valid" },
        { status: 400 }
      );
    }
    // Pindah waktu makan tetap mengikuti batas harian tujuan
    if (jenisMakan !== existing.jenisMakan) {
      const batas = BATAS_MAKAN[jenisMakan as JenisMakan];
      if (batas !== null) {
        const jumlah = await prisma.foodEntry.count({
          where: { dailyLogId: existing.dailyLogId, jenisMakan },
        });
        if (jumlah >= batas) {
          return NextResponse.json(
            { error: pesanBatasMakan(jenisMakan as JenisMakan) },
            { status: 409 }
          );
        }
      }
    }

    const angka = (value: unknown, fallback: number, max: number) => {
      const n = Number(value);
      return Number.isFinite(n) && n >= 0 && n <= max ? n : fallback;
    };
    const entry = await prisma.foodEntry.update({
      where: { id },
      data: {
        namaSnapshot,
        jenisMakan,
        kalori: angka(body.kalori, existing.kalori, 10000),
        protein: angka(body.protein, existing.protein, 1000),
        karbo: angka(body.karbo, existing.karbo, 2000),
        lemak: angka(body.lemak, existing.lemak, 1000),
      },
    });

    return NextResponse.json({ entry });
  } catch (err) {
    console.error("Ubah entri error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengubah entri" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "entries-delete",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const entry = await prisma.foodEntry.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!entry || entry.dailyLog.userId !== user.id) {
      return NextResponse.json({ error: "Entri tidak ditemukan" }, { status: 404 });
    }
    await prisma.foodEntry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus entri error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus entri" },
      { status: 500 }
    );
  }
}
