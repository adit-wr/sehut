import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, hashPassword, setSessionCookie, verifyPassword } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { validatePassword } from "@/lib/security";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "account-password",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");

    const user = await prisma.user.findUnique({ where: { id: current.id } });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Password saat ini salah" },
        { status: 400 }
      );
    }

    const passwordError = validatePassword(newPassword, user.username);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const passwordHash = await hashPassword(newPassword);
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
      select: { id: true, username: true, sessionVersion: true },
    });

    // Sesi saat ini diperbarui, sesi lain otomatis tidak berlaku
    await setSessionCookie({
      userId: updated.id,
      username: updated.username,
      v: updated.sessionVersion,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Ganti password error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengganti password" },
      { status: 500 }
    );
  }
}
