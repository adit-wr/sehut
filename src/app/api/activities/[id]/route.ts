import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import { isTanggalWajarUser } from "@/lib/timezone";
import { isGymActivityName, syncDailyLogGym } from "@/lib/activity-gym";
import { BATAS_OLAHRAGA, pesanBatasOlahraga } from "@/lib/limits";

const INTENSITAS = ["RINGAN", "SEDANG", "BERAT"];

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "activity-edit",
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
    const existing = await prisma.activity.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!existing || existing.dailyLog.userId !== user.id) {
      return NextResponse.json(
        { error: "Catatan olahraga tidak ditemukan" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const tanggal = String(body.tanggal ?? existing.dailyLog.tanggal);
    if (!(await isTanggalWajarUser(tanggal))) {
      return NextResponse.json(
        { error: "Tanggal tidak valid atau di masa depan" },
        { status: 400 }
      );
    }
    const nama = cleanText(body.nama, 60) ?? existing.nama;
    const durasiMenit = Number(body.durasiMenit ?? existing.durasiMenit);
    if (!Number.isFinite(durasiMenit) || durasiMenit < 1 || durasiMenit > 600) {
      return NextResponse.json(
        { error: "Durasi olahraga harus 1–600 menit" },
        { status: 400 }
      );
    }
    const intensitas = String(body.intensitas ?? existing.intensitas);
    if (!INTENSITAS.includes(intensitas)) {
      return NextResponse.json({ error: "Intensitas tidak valid" }, { status: 400 });
    }
    const catatan =
      body.catatan === undefined ? existing.catatan : cleanText(body.catatan, 300);

    const targetLog = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    if (targetLog.id !== existing.dailyLogId) {
      const jumlahTujuan = await prisma.activity.count({
        where: { dailyLogId: targetLog.id },
      });
      if (jumlahTujuan >= BATAS_OLAHRAGA) {
        return NextResponse.json(
          { error: pesanBatasOlahraga() },
          { status: 409 }
        );
      }
    }

    const activity = await prisma.activity.update({
      where: { id },
      data: {
        dailyLogId: targetLog.id,
        nama,
        durasiMenit: Math.round(durasiMenit),
        intensitas,
        catatan,
      },
    });

    // Selaraskan flag gym pada log lama maupun baru
    await syncDailyLogGym(targetLog.id);
    if (targetLog.id !== existing.dailyLog.id) {
      await syncDailyLogGym(existing.dailyLog.id);
    }

    return NextResponse.json({ activity });
  } catch (err) {
    console.error("Ubah olahraga error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengubah olahraga" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "activity-delete",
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
    const activity = await prisma.activity.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!activity || activity.dailyLog.userId !== user.id) {
      return NextResponse.json(
        { error: "Catatan olahraga tidak ditemukan" },
        { status: 404 }
      );
    }
    await prisma.activity.delete({ where: { id } });
    if (isGymActivityName(activity.nama)) {
      await syncDailyLogGym(activity.dailyLogId);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus olahraga error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus olahraga" },
      { status: 500 }
    );
  }
}
