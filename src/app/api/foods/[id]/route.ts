import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { cleanText } from "@/lib/security";

type Params = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "foods-edit",
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const food = await prisma.food.findUnique({ where: { id } });
    if (!food || food.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Makanan tidak ditemukan atau bukan milik Anda" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const nama = cleanText(body.nama) ?? food.nama;
    const parseOptional = (val: unknown) => {
      if (val === null || val === "" || val === undefined) return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? n : null;
    };

    const data = {
      nama: nama || food.nama,
      kaloriPer100g: Number.isFinite(Number(body.kaloriPer100g))
        ? Number(body.kaloriPer100g)
        : food.kaloriPer100g,
      proteinPer100g: Number.isFinite(Number(body.proteinPer100g))
        ? Number(body.proteinPer100g)
        : food.proteinPer100g,
      karboPer100g: Number.isFinite(Number(body.karboPer100g))
        ? Number(body.karboPer100g)
        : food.karboPer100g,
      lemakPer100g: Number.isFinite(Number(body.lemakPer100g))
        ? Number(body.lemakPer100g)
        : food.lemakPer100g,
      gramPerPorsi: parseOptional(body.gramPerPorsi),
      gramPerButir: parseOptional(body.gramPerButir),
      gramPerSdm: parseOptional(body.gramPerSdm),
    };

    const updated = await prisma.food.update({ where: { id }, data });
    return NextResponse.json({ food: updated });
  } catch (err) {
    console.error("Update food error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengubah makanan" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "foods-edit",
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const food = await prisma.food.findUnique({ where: { id } });
    if (!food || food.ownerId !== user.id) {
      return NextResponse.json(
        { error: "Makanan tidak ditemukan atau bukan milik Anda" },
        { status: 404 }
      );
    }
    await prisma.food.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete food error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus makanan" },
      { status: 500 }
    );
  }
}
