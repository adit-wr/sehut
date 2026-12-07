import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isTanggalWajarUser } from "@/lib/timezone";
import { guardAddBurst, guardMutation } from "@/lib/api-guard";
import { hitungDurasiTidur } from "@/lib/calc";
import { BATAS_TIDUR_PER_TIPE, pesanBatasTidur } from "@/lib/limits";

const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "sleep-create",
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
      kunci: "sleeps-add",
      perHari: 30,
    });
    if (burstError) return burstError;

    const body = await req.json();
    const mulai = String(body.mulai ?? "").trim();
    const bangun = String(body.bangun ?? "").trim();
    const tipe = String(body.tipe ?? "MALAM");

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

    // Tidur dicatat pada tanggal BANGUN
    const tanggalBangun = bangun.slice(0, 10);
    if (!(await isTanggalWajarUser(tanggalBangun))) {
      return NextResponse.json(
        { error: "Tanggal bangun tidak valid atau di masa depan" },
        { status: 400 }
      );
    }
    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal: tanggalBangun } },
      update: {},
      create: { userId: user.id, tanggal: tanggalBangun },
    });

    const jumlahTidur = await prisma.sleepEntry.count({
      where: { dailyLogId: log.id, tipe },
    });
    if (jumlahTidur >= BATAS_TIDUR_PER_TIPE) {
      return NextResponse.json(
        { error: pesanBatasTidur(tipe) },
        { status: 409 }
      );
    }

    const sleep = await prisma.sleepEntry.create({
      data: {
        dailyLogId: log.id,
        mulai,
        bangun,
        durasiMenit,
        tipe,
      },
    });

    return NextResponse.json({ sleep, tanggal: tanggalBangun }, { status: 201 });
  } catch (err) {
    console.error("Tambah tidur error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan jadwal tidur" },
      { status: 500 }
    );
  }
}
