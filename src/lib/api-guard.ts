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
 * - batasi jumlah request per IP DAN per user (bila sudah login)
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

  const checks = [
    consumeRateLimit(`${options.key}:ip:${ip}`, limit, windowMs),
  ];
  if (userKey) {
    checks.push(
      consumeRateLimit(`${options.key}:user:${userKey}`, limit, windowMs)
    );
  }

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
