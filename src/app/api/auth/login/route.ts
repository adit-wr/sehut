import { NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { adminPassword, adminUsername } from "@/lib/env";
import { catatLogin } from "@/lib/session-tracking";
import { tujuanSetelahLogin } from "@/lib/nav";
import {
  consumeRateLimit,
  getClientIp,
  isAllowedOrigin,
  normalizeUsername,
} from "@/lib/security";

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

function samaPersis(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

function salah() {
  return NextResponse.json(
    { error: "Username atau password salah" },
    { status: 401 }
  );
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Origin tidak diizinkan" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const body = await req.json().catch(() => ({}));
  const username = normalizeUsername(body.username);
  const password = String(body.password ?? "");

  // Batasi per IP dan per username untuk mencegah credential stuffing
  const [byIp, byUser] = await Promise.all([
    consumeRateLimit(`login:ip:${ip}`, MAX_ATTEMPTS, WINDOW_MS),
    consumeRateLimit(`login:user:${username || "blank"}`, MAX_ATTEMPTS, WINDOW_MS),
  ]);
  const limited = !byIp.allowed || !byUser.allowed;
  if (limited) {
    const retryAfter = Math.max(byIp.retryAfter, byUser.retryAfter);
    return NextResponse.json(
      { error: `Terlalu banyak percobaan login. Coba lagi dalam ${retryAfter} detik.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    );
  }

  if (!username || !password) {
    return NextResponse.json(
      { error: "Username dan password wajib diisi" },
      { status: 400 }
    );
  }

  // Admin tersembunyi: kredensial hanya dari environment variable.
  const superUsername = adminUsername();
  const superPassword = adminPassword();

  if (superUsername && username === superUsername) {
    if (!superPassword || !samaPersis(password, superPassword)) {
      await verifyPassword(password, DUMMY_PASSWORD_HASH);
      return salah();
    }
    const existingAdmin = await prisma.user.findUnique({
      where: { username },
      select: { role: true },
    });
    if (existingAdmin && existingAdmin.role !== "ADMIN") {
      console.error(
        "[admin] Username admin sudah dipakai akun user biasa; login admin ditolak."
      );
      return salah();
    }
    const passwordHash = await hashPassword(superPassword);
    const admin = await prisma.user.upsert({
      where: { username },
      update: { role: "ADMIN" },
      create: {
        username,
        name: "Administrator",
        role: "ADMIN",
        passwordHash,
      },
      include: { profile: true },
    });
    await catatLogin(admin.id);
    await setSessionCookie({
      userId: admin.id,
      username: admin.username,
      v: admin.sessionVersion,
    });
    return NextResponse.json({
      destination: tujuanSetelahLogin({
        isSuperAdmin: true,
        hasProfile: Boolean(admin.profile),
      }),
      user: {
        id: admin.id,
        username: admin.username,
        name: admin.name,
        role: admin.role,
        isSuperAdmin: true,
        hasProfile: Boolean(admin.profile),
      },
    });
  }

  const user = await prisma.user.findUnique({
    where: { username },
    include: { profile: true },
  });

  // Selalu jalankan bcrypt comparison untuk menyamakan timing
  const valid = await verifyPassword(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH
  );

  if (!user || !valid) {
    return salah();
  }

  await catatLogin(user.id);
  await setSessionCookie({
    userId: user.id,
    username: user.username,
    v: user.sessionVersion,
  });

  return NextResponse.json({
    destination: tujuanSetelahLogin({ hasProfile: Boolean(user.profile) }),
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      isSuperAdmin: false,
      hasProfile: Boolean(user.profile),
    },
  });
}
