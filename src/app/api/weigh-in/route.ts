import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isTanggalWajarUser } from "@/lib/timezone";
import { guardMutation } from "@/lib/api-guard";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "weighin",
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
    const tanggal = String(body.tanggal ?? "");
    const bbKg = Number(body.bbKg);
    if (!(await isTanggalWajarUser(tanggal))) {
      return NextResponse.json(
        { error: "Tanggal tidak valid atau di masa depan" },
        { status: 400 }
      );
    }
    if (!Number.isFinite(bbKg) || bbKg < 20 || bbKg > 300) {
      return NextResponse.json(
        { error: "Berat badan harus antara 20–300 kg" },
        { status: 400 }
      );
    }

    const log = await prisma.dailyLog.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: {},
      create: { userId: user.id, tanggal },
    });

    const weighIn = await prisma.weighIn.upsert({
      where: { userId_tanggal: { userId: user.id, tanggal } },
      update: { bbKg, dailyLogId: log.id },
      create: { userId: user.id, tanggal, bbKg, dailyLogId: log.id },
    });

    return NextResponse.json({ weighIn });
  } catch (err) {
    console.error("Weigh-in error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan BB" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const guardError = await guardMutation(req, {
    key: "weighin",
    limit: 30,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { searchParams } = new URL(req.url);
    const tanggal = searchParams.get("tanggal");
    if (!tanggal) {
      return NextResponse.json({ error: "Tanggal wajib diisi" }, { status: 400 });
    }
    await prisma.weighIn.deleteMany({
      where: { userId: user.id, tanggal },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus weigh-in error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus BB" },
      { status: 500 }
    );
  }
}
