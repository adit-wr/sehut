import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardAddBurst, guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import { isTanggalWajarUser } from "@/lib/timezone";
import type { JenisMakan } from "@/lib/calc";
import { BATAS_MAKAN, pesanBatasMakan } from "@/lib/limits";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "entries-create",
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
      kunci: "entries-add",
      perHari: 100,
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

    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    const namaSnapshot = cleanText(body.namaSnapshot, 200);
    if (!namaSnapshot) {
      return NextResponse.json(
        { error: "Nama asupan wajib diisi" },
        { status: 400 }
      );
    }

    const jenisMakan = String(body.jenisMakan ?? "SIANG") as JenisMakan;
    if (!["SARAPAN", "SIANG", "MALAM", "SNACK"].includes(jenisMakan)) {
      return NextResponse.json(
        { error: "Jenis makan tidak valid" },
        { status: 400 }
      );
    }

    const batas = BATAS_MAKAN[jenisMakan];
    if (batas !== null) {
      const jumlahMakan = await prisma.foodEntry.count({
        where: { dailyLogId: log.id, jenisMakan },
      });
      if (jumlahMakan >= batas) {
        return NextResponse.json(
          { error: pesanBatasMakan(jenisMakan) },
          { status: 409 }
        );
      }
    }

    const kalori = Number(body.kalori);
    const protein = Number(body.protein);
    const karbo = Number(body.karbo);
    const lemak = Number(body.lemak);
    if (
      ![kalori, protein, karbo, lemak].every(
        (v) => Number.isFinite(v) && v >= 0 && v <= 20000
      ) ||
      kalori > 10000
    ) {
      return NextResponse.json(
        { error: "Data nutrisi tidak valid" },
        { status: 400 }
      );
    }

    // Tolak duplikat persis yang dikirim berulang dalam 15 detik
    const duplikat = await prisma.foodEntry.findFirst({
      where: {
        dailyLogId: log.id,
        namaSnapshot,
        jenisMakan,
        kalori,
        protein,
        karbo,
        lemak,
        createdAt: { gte: new Date(Date.now() - 15000) },
      },
    });
    if (duplikat) {
      return NextResponse.json(
        { error: "Entri yang sama baru saja ditambahkan." },
        { status: 409 }
      );
    }

    const entry = await prisma.foodEntry.create({
      data: {
        dailyLogId: log.id,
        jenisMakan,
        namaSnapshot,
        jumlah: 1,
        satuan: "PORSI",
        gramDihitung: 0,
        kalori,
        protein,
        karbo,
        lemak,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("Tambah makanan error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menambah asupan" },
      { status: 500 }
    );
  }
}
