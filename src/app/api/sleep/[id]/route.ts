import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isTanggalWajarUser } from "@/lib/timezone";
import { BATAS_TIDUR_PER_TIPE, pesanBatasTidur } from "@/lib/limits";
import { guardMutation } from "@/lib/api-guard";
import { hitungDurasiTidur } from "@/lib/calc";

const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "sleep-edit",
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
    const existing = await prisma.sleepEntry.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!existing || existing.dailyLog.userId !== user.id) {
      return NextResponse.json({ error: "Catatan tidur tidak ditemukan" }, { status: 404 });
    }

    const body = await req.json();
    const mulai = String(body.mulai ?? "").trim();
    const bangun = String(body.bangun ?? "").trim();
    const tipe = String(body.tipe ?? existing.tipe);

    if (!DATETIME_LOCAL_RE.test(mulai) || !DATETIME_LOCAL_RE.test(bangun)) {
      return NextResponse.json(
        { error: "Waktu tidur dan bangun tidak valid" },
        { status: 400 }
      );
    }
    const durasiMenit = hitungDurasiTidur(mulai, bangun);
    if (durasiMenit === null) {
      return NextResponse.json(
        { error: "Waktu bangun harus setelah waktu tidur (maksimal 24 jam)" },
        { status: 400 }
      );
    }
    if (!["MALAM", "SIANG"].includes(tipe)) {
      return NextResponse.json({ error: "Tipe tidur tidak valid" }, { status: 400 });
    }
    const tanggalBangun = bangun.slice(0, 10);
    if (!(await isTanggalWajarUser(tanggalBangun))) {
      return NextResponse.json(
        { error: "Tanggal bangun tidak valid atau di masa depan" },
        { status: 400 }
      );
    }

    // Pindahkan ke log tanggal bangun bila tanggalnya berubah
    const targetLog = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal: tanggalBangun } },
      update: {},
      create: { userId: user.id, tanggal: tanggalBangun },
    });

    // Pindah tanggal/tipe tetap mengikuti batas harian tujuan
    if (targetLog.id !== existing.dailyLogId || tipe !== existing.tipe) {
      const jumlahTujuan = await prisma.sleepEntry.count({
        where: {
          dailyLogId: targetLog.id,
          tipe,
          id: { not: id },
        },
      });
      if (jumlahTujuan >= BATAS_TIDUR_PER_TIPE) {
        return NextResponse.json(
          { error: pesanBatasTidur(tipe) },
          { status: 409 }
        );
      }
    }

    const sleep = await prisma.sleepEntry.update({
      where: { id },
      data: {
        mulai,
        bangun,
        durasiMenit,
        tipe,
        dailyLogId: targetLog.id,
      },
    });

    return NextResponse.json({ sleep, tanggal: tanggalBangun });
  } catch (err) {
    console.error("Ubah tidur error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengubah jadwal tidur" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "sleep-delete",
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
    const sleep = await prisma.sleepEntry.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!sleep || sleep.dailyLog.userId !== user.id) {
      return NextResponse.json(
        { error: "Catatan tidur tidak ditemukan" },
        { status: 404 }
      );
    }
    await prisma.sleepEntry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus tidur error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus tidur" },
      { status: 500 }
    );
  }
}
