import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "entries-delete",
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
    const entry = await prisma.foodEntry.findUnique({
      where: { id },
      include: { dailyLog: true },
    });
    if (!entry || entry.dailyLog.userId !== user.id) {
      return NextResponse.json(
        { error: "Entri tidak ditemukan" },
        { status: 404 }
      );
    }
    await prisma.foodEntry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus entri error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus entri" },
      { status: 500 }
    );
  }
}
