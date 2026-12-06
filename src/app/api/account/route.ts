import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clearSessionCookie, getCurrentUser, verifyPassword } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";

export async function DELETE(req: Request) {
  const guardError = await guardMutation(req, {
    key: "account-delete",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const password = String(body.password ?? "");

    const user = await prisma.user.findUnique({ where: { id: current.id } });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Password salah. Akun tidak dihapus." },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id: user.id } });
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Hapus akun error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menghapus akun" },
      { status: 500 }
    );
  }
}
