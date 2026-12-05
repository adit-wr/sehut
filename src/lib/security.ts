import { prisma } from "./db";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const RESERVED_USERNAMES = new Set([
  "admin",
  "root",
  "system",
  "sehut",
  "support",
  "api",
  "undefined",
  "null",
]);

export function normalizeUsername(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

export function isValidUsername(value: string): boolean {
  return USERNAME_RE.test(value) && !RESERVED_USERNAMES.has(value);
}

export function validatePassword(value: unknown, username?: string) {
  const password = String(value ?? "");
  if (password.length < 8) return "Password minimal 8 karakter";
  if (password.length > 72) return "Password maksimal 72 karakter";
  if (username && password.toLowerCase().includes(username.toLowerCase())) {
    return "Password tidak boleh mengandung username";
  }
  return null;
}

/** Batasi panjang teks bebas dan buang karakter kontrol (anti XSS/DoS). */
export function cleanText(value: unknown, maxLength = 300): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLength);
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded
      .split(",")[0]
      .trim()
      .slice(0, 64) || "unknown";
  }
  return (
    req.headers.get("x-real-ip")?.trim().slice(0, 64) || "local"
  );
}

/**
 * CSRF dasar: untuk request dengan Origin (browser), pastikan asalnya sama
 * dengan host. Request tanpa Origin (curl/server) tetap diizinkan.
 */
export function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const host = req.headers.get("host");
    return Boolean(host) && originUrl.host === host;
  } catch {
    return false;
  }
}

/**
 * Rate limit fixed-window berbasis DB (tahan restart & multi-instance).
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfter: number }> {
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs);

  const record = await prisma.rateLimit.upsert({
    where: { key_windowStart: { key, windowStart } },
    update: { count: { increment: 1 } },
    create: { key, windowStart, count: 1 },
  });

  // Pembersihan probabilistik agar tabel tidak membengkak
  if (Math.random() < 0.05) {
    prisma.rateLimit
      .deleteMany({ where: { windowStart: { lt: new Date(now - windowMs * 2) } } })
      .catch(() => {});
  }

  return {
    allowed: record.count <= limit,
    retryAfter: Math.max(
      1,
      Math.ceil((windowStart.getTime() + windowMs - now) / 1000)
    ),
  };
}

export async function rateLimitResponse(
  key: string,
  limit: number,
  windowMs: number
) {
  return consumeRateLimit(key, limit, windowMs);
}
