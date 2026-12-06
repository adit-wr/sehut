import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clearSessionCookie, hashPassword } from "@/lib/auth";
import { generateRecoveryCodes, hashRecoveryCode } from "@/lib/recovery";
import {
  consumeRateLimit,
  cleanText,
  getClientIp,
  isAllowedOrigin,
  isValidUsername,
  normalizeUsername,
  validatePassword,
} from "@/lib/security";

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Origin tidak diizinkan" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const limit = await consumeRateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfter} detik.` },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
    );
  }

  try {
    const body = await req.json();
    const username = normalizeUsername(body.username);
    const name = cleanText(body.name, 100) ?? "";
    const password = String(body.password ?? "");

    if (!isValidUsername(username)) {
      return NextResponse.json(
        {
          error:
            "Username harus 3–20 karakter, hanya huruf kecil, angka, dan underscore",
        },
        { status: 400 }
      );
    }
    if (name.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap minimal 2 karakter" },
        { status: 400 }
      );
    }
    const passwordError = validatePassword(password, username);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      // Pesan generik agar tidak membedakan "sudah terdaftar" dengan error lain
      return NextResponse.json(
        { error: "Registrasi gagal. Username tidak tersedia." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const recoveryCodes = generateRecoveryCodes();
    const user = await prisma.user.create({
      data: {
        username,
        name,
        passwordHash,
        recoveryCodes: {
          createMany: {
            data: recoveryCodes.map((code) => ({
              codeHash: hashRecoveryCode(code),
            })),
          },
        },
      },
      select: { id: true, username: true, name: true },
    });

    // Register tidak membuat sesi: user harus login manual.
    await clearSessionCookie();

    // Kode pemulihan hanya ditampilkan SEKALI di sini (disimpan sebagai hash).
    return NextResponse.json({ user, recoveryCodes }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftar" },
      { status: 500 }
    );
  }
}
