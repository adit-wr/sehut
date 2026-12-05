import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isSuperAdmin } from "@/lib/admin";
import { guardMutation } from "@/lib/api-guard";
import { normalizeUsername } from "@/lib/security";

type Params = { params: Promise<{ userId: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const guardError = await guardMutation(req, {
    key: "admin-role",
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
    const body = await req.json().catch(() => ({}));
    const role = String(body.role ?? "");

    if (!["USER", "ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Role tidak valid" }, { status: 400 });
    }
    if (userId === me.id) {
      return NextResponse.json(
        { error: "Tidak bisa mengubah role akun sendiri" },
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
    const adminUsername = normalizeUsername(process.env.ADMIN_USERNAME ?? "");
    if (target.username === adminUsername) {
      return NextResponse.json(
        { error: "Role admin utama diatur lewat environment variable" },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: { role, sessionVersion: { increment: 1 } },
    });
    await prisma.adminAuditLog.create({
      data: {
        adminId: me.id,
        action: role === "ADMIN" ? "PROMOTE_ADMIN" : "DEMOTE_ADMIN",
        targetId: userId,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Ubah role error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengubah role" },
      { status: 500 }
    );
  }
}
