import { NextResponse } from "next/server";
import {
  consumeRateLimit,
  getClientIp,
  isAllowedOrigin,
} from "./security";
import { getSession } from "./auth";

/**
 * Guard untuk semua endpoint yang mengubah data:
 * - tolak Origin lintas situs (CSRF dasar)
 * - batasi jumlah request per user (IP hanya dipakai bila belum login)
 */
export async function guardMutation(
  req: Request,
  options: {
    key: string;
    limit?: number;
    windowMs?: number;
    perUser?: string;
  }
): Promise<NextResponse | null> {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: "Origin tidak diizinkan" }, { status: 403 });
  }

  const windowMs = options.windowMs ?? 60 * 1000;
  const limit = options.limit ?? 60;
  const ip = getClientIp(req);

  const session = await getSession();
  const userKey = options.perUser ?? session?.userId;

  // Utamakan per user (IP bisa berpindah); IP hanya untuk request tanpa sesi.
  const checks = [
    userKey
      ? consumeRateLimit(`${options.key}:user:${userKey}`, limit, windowMs)
      : consumeRateLimit(`${options.key}:ip:${ip}`, limit, windowMs),
  ];

  const results = await Promise.all(checks);
  const blocked = results.find((r) => !r.allowed);
  if (blocked) {
    return NextResponse.json(
      {
        error: `Terlalu banyak request. Coba lagi dalam ${blocked.retryAfter} detik.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(blocked.retryAfter) },
      }
    );
  }

  return null;
}
