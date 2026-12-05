import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "sleep-delete",
    limit: 60,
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
      return NextResponse.json({ error: "Catatan tidur tidak ditemukan" }, { status: 404 });
    }
    await prisma.sleepEntry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus tidur error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus jadwal tidur" },
      { status: 500 }
    );
  }
}
