import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import {
  consumeRateLimit,
  getClientIp,
  isAllowedOrigin,
  normalizeUsername,
  validatePassword,
} from "@/lib/security";
import { hashRecoveryCode } from "@/lib/recovery";

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Origin tidak diizinkan" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = await consumeRateLimit(
    `recover:ip:${ip}`,
    5,
    30 * 60 * 1000
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfter} detik.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  try {
    const body = await req.json();
    const username = normalizeUsername(body.username);
    const code = String(body.code ?? "");
    const newPassword = String(body.newPassword ?? "");

    // Pesan generik agar tidak membocorkan username/kode mana yang salah
    const gagal = () =>
      NextResponse.json(
        { error: "Username atau kode pemulihan tidak valid" },
        { status: 400 }
      );

    if (!username || !code || !newPassword) {
      return NextResponse.json(
        { error: "Username, kode pemulihan, dan password baru wajib diisi" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user) return gagal();

    const passwordError = validatePassword(newPassword, user.username);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const codeHash = hashRecoveryCode(code);
    const recovery = await prisma.recoveryCode.findFirst({
      where: { userId: user.id, codeHash, usedAt: null },
    });
    if (!recovery) return gagal();

    const passwordHash = await hashPassword(newPassword);
    await prisma.$transaction([
      prisma.recoveryCode.update({
        where: { id: recovery.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 },
        },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Recover error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memulihkan akun" },
      { status: 500 }
    );
  }
}
