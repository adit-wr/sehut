import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isSuperAdmin } from "@/lib/admin";
import { guardMutation } from "@/lib/api-guard";

type Params = { params: Promise<{ userId: string }> };

export async function POST(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "admin-force-logout",
    limit: 20,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const me = await isSuperAdmin();
    if (!me) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const { userId } = await params;
    if (userId === me.id) {
      return NextResponse.json(
        { error: "Tidak bisa memaksa logout akun sendiri" },
        { status: 400 }
      );
    }
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!target) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan" },
        { status: 404 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: { sessionVersion: { increment: 1 } },
    });
    await prisma.adminAuditLog.create({
      data: { adminId: me.id, action: "FORCE_LOGOUT", targetId: userId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Paksa logout error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}
