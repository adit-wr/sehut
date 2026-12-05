import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  DUMMY_PASSWORD_HASH,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import {
  consumeRateLimit,
  getClientIp,
  isAllowedOrigin,
  normalizeUsername,
} from "@/lib/security";

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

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
    return NextResponse.json(
      { error: "Username atau password salah" },
      { status: 401 }
    );
  }

  await setSessionCookie({ userId: user.id, username: user.username });

  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      hasProfile: Boolean(user.profile),
    },
  });
}
