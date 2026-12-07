import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardAddBurst, guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import { isTanggalWajarUser } from "@/lib/timezone";
import { isGymActivityName, syncDailyLogGym } from "@/lib/activity-gym";
import { BATAS_OLAHRAGA, pesanBatasOlahraga } from "@/lib/limits";

const INTENSITAS = ["RINGAN", "SEDANG", "BERAT"];

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "activity-create",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const burstError = await guardAddBurst(user.id, {
      kunci: "activities-add",
      perHari: 40,
    });
    if (burstError) return burstError;

    const body = await req.json();
    const tanggal = String(body.tanggal ?? "");
    if (!(await isTanggalWajarUser(tanggal))) {
      return NextResponse.json(
        { error: "Tanggal tidak valid atau di masa depan" },
        { status: 400 }
      );
    }

    const nama = cleanText(body.nama, 60);
    if (!nama) {
      return NextResponse.json(
        { error: "Nama olahraga wajib diisi" },
        { status: 400 }
      );
    }

    const durasiMenit = Number(body.durasiMenit);
    if (
      !Number.isFinite(durasiMenit) ||
      durasiMenit < 1 ||
      durasiMenit > 600
    ) {
      return NextResponse.json(
        { error: "Durasi olahraga harus 1–600 menit" },
        { status: 400 }
      );
    }

    const intensitas = String(body.intensitas ?? "SEDANG");
    if (!INTENSITAS.includes(intensitas)) {
      return NextResponse.json(
        { error: "Intensitas tidak valid" },
        { status: 400 }
      );
    }
    const catatan = cleanText(body.catatan, 300);

    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    const jumlahOlahraga = await prisma.activity.count({
      where: { dailyLogId: log.id },
    });
    if (jumlahOlahraga >= BATAS_OLAHRAGA) {
      return NextResponse.json(
        { error: pesanBatasOlahraga() },
        { status: 409 }
      );
    }

    const activity = await prisma.activity.create({
      data: {
        dailyLogId: log.id,
        nama,
        durasiMenit: Math.round(durasiMenit),
        intensitas,
        catatan,
      },
    });

    if (isGymActivityName(activity.nama)) {
      await syncDailyLogGym(log.id);
    }

    return NextResponse.json({ activity }, { status: 201 });
  } catch (err) {
    console.error("Tambah olahraga error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan olahraga" },
      { status: 500 }
    );
  }
}
