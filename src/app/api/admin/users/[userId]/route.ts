import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isSuperAdmin } from "@/lib/admin";
import { guardMutation } from "@/lib/api-guard";
import { adminUsername } from "@/lib/env";

type Params = { params: Promise<{ userId: string }> };

export async function DELETE(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "admin-delete-user",
    limit: 10,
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
        { error: "Tidak bisa menghapus akun sendiri" },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true },
    });
    if (!target) {
      return NextResponse.json(
        { error: "Pengguna tidak ditemukan" },
        { status: 404 }
      );
    }
    if (target.username === adminUsername()) {
      return NextResponse.json(
        { error: "Akun super admin dari environment tidak bisa dihapus" },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id: userId } });
    await prisma.adminAuditLog.create({
      data: { adminId: me.id, action: "DELETE_USER", targetId: userId },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus user admin error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus pengguna" },
      { status: 500 }
    );
  }
}
