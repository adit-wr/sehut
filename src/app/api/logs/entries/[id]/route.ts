import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Params) {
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
