export const instant = false;

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();

  const foods = await prisma.food.findMany({
    where: {
      OR: [{ ownerId: null }, { ownerId: user.id }],
      ...(q
        ? {
            nama: {
              contains: q,
            },
          }
        : {}),
    },
    orderBy: [{ isCustom: "asc" }, { nama: "asc" }],
    take: q ? 50 : 200,
  });

  return NextResponse.json({ foods });
}

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "foods-create",
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const nama = cleanText(body.nama) ?? "";
    if (!nama) {
      return NextResponse.json(
        { error: "Nama makanan wajib diisi" },
        { status: 400 }
      );
    }
    const kaloriPer100g = Number(body.kaloriPer100g);
    const proteinPer100g = Number(body.proteinPer100g ?? 0);
    const karboPer100g = Number(body.karboPer100g ?? 0);
    const lemakPer100g = Number(body.lemakPer100g ?? 0);
    const parseOptional = (val: unknown) => {
      if (val === null || val === "" || val === undefined) return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const gramPerPorsi = parseOptional(body.gramPerPorsi);
    const gramPerButir = parseOptional(body.gramPerButir);
    const gramPerSdm = parseOptional(body.gramPerSdm);

    if (
      !nama ||
      !Number.isFinite(kaloriPer100g) ||
      kaloriPer100g < 0 ||
      !Number.isFinite(proteinPer100g) ||
      proteinPer100g < 0 ||
      !Number.isFinite(karboPer100g) ||
      karboPer100g < 0 ||
      !Number.isFinite(lemakPer100g) ||
      lemakPer100g < 0
    ) {
      return NextResponse.json(
        { error: "Data nutrisi tidak valid" },
        { status: 400 }
      );
    }

    const food = await prisma.food.create({
      data: {
        ownerId: user.id,
        nama,
        kaloriPer100g,
        proteinPer100g,
        karboPer100g,
        lemakPer100g,
        gramPerPorsi,
        gramPerButir,
        gramPerSdm,
        isCustom: true,
      },
    });

    return NextResponse.json({ food }, { status: 201 });
  } catch (err) {
    console.error("Create food error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan makanan" },
      { status: 500 }
    );
  }
}
