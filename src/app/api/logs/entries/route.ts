import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import { hitungNutrisiDariGram, type JenisMakan } from "@/lib/calc";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "entries-create",
    limit: 120,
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
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
      return NextResponse.json({ error: "Tanggal tidak valid" }, { status: 400 });
    }

    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    const namaSnapshot = cleanText(body.namaSnapshot, 200);
    if (!namaSnapshot) {
      return NextResponse.json(
        { error: "Nama makanan wajib diisi" },
        { status: 400 }
      );
    }

    const gram = Number(body.gram);
    const jenisMakan = String(body.jenisMakan ?? "SIANG") as JenisMakan;
    if (!Number.isFinite(gram) || gram <= 0 || gram > 5000) {
      return NextResponse.json(
        { error: "Jumlah gram tidak valid (1–5000)" },
        { status: 400 }
      );
    }
    if (!["SARAPAN", "SIANG", "MALAM", "SNACK"].includes(jenisMakan)) {
      return NextResponse.json(
        { error: "Jenis makan tidak valid" },
        { status: 400 }
      );
    }

    const kaloriPer100g = Number(body.kaloriPer100g);
    const proteinPer100g = Number(body.proteinPer100g);
    const karboPer100g = Number(body.karboPer100g);
    const lemakPer100g = Number(body.lemakPer100g);
    if (
      ![kaloriPer100g, proteinPer100g, karboPer100g, lemakPer100g].every(
        (v) => Number.isFinite(v) && v >= 0 && v <= 2000
      )
    ) {
      return NextResponse.json(
        { error: "Data nutrisi tidak valid" },
        { status: 400 }
      );
    }

    const nutrisi = hitungNutrisiDariGram({
      gram,
      kaloriPer100g,
      proteinPer100g,
      karboPer100g,
      lemakPer100g,
    });

    const entry = await prisma.foodEntry.create({
      data: {
        dailyLogId: log.id,
        jenisMakan,
        namaSnapshot,
        jumlah: gram,
        satuan: "GRAM",
        gramDihitung: gram,
        ...nutrisi,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("Tambah makanan error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menambah makanan" },
      { status: 500 }
    );
  }
}
