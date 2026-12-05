import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";
import {
  konversiKeGram,
  hitungNutrisiDariGram,
  type SatuanMakanan,
  type JenisMakan,
} from "@/lib/calc";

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

    const foodId = body.foodId ? String(body.foodId) : null;
    const food = foodId
      ? await prisma.food.findFirst({
          where: {
            id: foodId,
            OR: [{ ownerId: null }, { ownerId: user.id }],
          },
        })
      : null;

    const namaSnapshot = cleanText(body.namaSnapshot) ?? food?.nama ?? "";
    if (!namaSnapshot) {
      return NextResponse.json(
        { error: "Nama makanan wajib diisi" },
        { status: 400 }
      );
    }

    const jumlah = Number(body.jumlah);
    const satuan = String(body.satuan ?? "GRAM") as SatuanMakanan;
    const jenisMakan = String(body.jenisMakan ?? "SIANG") as JenisMakan;

    if (
      !["GRAM", "PORSI", "BUTIR", "SDM"].includes(satuan) ||
      !["SARAPAN", "SIANG", "MALAM", "SNACK"].includes(jenisMakan)
    ) {
      return NextResponse.json(
        { error: "Satuan atau jenis makan tidak valid" },
        { status: 400 }
      );
    }

    const konversi = konversiKeGram({
      jumlah,
      satuan,
      gramPerPorsi: food?.gramPerPorsi ?? body.gramPerPorsi,
      gramPerButir: food?.gramPerButir ?? body.gramPerButir,
      gramPerSdm: food?.gramPerSdm ?? body.gramPerSdm,
    });
    if (konversi.gram === null) {
      return NextResponse.json({ error: konversi.error }, { status: 400 });
    }

    // Nilai nutrisi diambil dari master makanan jika ada, atau dari input manual
    const kaloriPer100g = Number(
      body.kaloriPer100g ?? food?.kaloriPer100g ?? 0
    );
    const proteinPer100g = Number(
      body.proteinPer100g ?? food?.proteinPer100g ?? 0
    );
    const karboPer100g = Number(body.karboPer100g ?? food?.karboPer100g ?? 0);
    const lemakPer100g = Number(body.lemakPer100g ?? food?.lemakPer100g ?? 0);

    if (
      ![kaloriPer100g, proteinPer100g, karboPer100g, lemakPer100g].every(
        (v) => Number.isFinite(v) && v >= 0
      )
    ) {
      return NextResponse.json(
        { error: "Data nutrisi tidak valid" },
        { status: 400 }
      );
    }

    const nutrisi = hitungNutrisiDariGram({
      gram: konversi.gram,
      kaloriPer100g,
      proteinPer100g,
      karboPer100g,
      lemakPer100g,
    });

    const entry = await prisma.foodEntry.create({
      data: {
        dailyLogId: log.id,
        foodId,
        jenisMakan,
        namaSnapshot,
        jumlah,
        satuan,
        gramDihitung: konversi.gram,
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
