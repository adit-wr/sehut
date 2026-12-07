import { createHash } from "node:crypto";
import { prisma } from "./db";
import { DEFAULT_TIMEZONE, getTodayString } from "./calc";
import { adminUsername } from "./env";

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
  const admin = adminUsername();
  return (
    USERNAME_RE.test(value) &&
    !RESERVED_USERNAMES.has(value) &&
    (!admin || value !== admin)
  );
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

/**
 * Format YYYY-MM-DD, tidak di masa depan (menurut zona waktu user),
 * dan tidak sebelum 2000.
 */
export function isTanggalWajar(
  value: unknown,
  timeZone: string = DEFAULT_TIMEZONE
): boolean {
  const tanggal = String(value ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return false;
  const [y, m, d] = tanggal.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return false;
  }
  return tanggal >= "2000-01-01" && tanggal <= getTodayString(timeZone);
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
  // Jangan simpan IP/username mentah di database
  const safeKey = createHash("sha256").update(key).digest("hex").slice(0, 32);

  const record = await prisma.rateLimit.upsert({
    where: { key_windowStart: { key: safeKey, windowStart } },
    update: { count: { increment: 1 } },
    create: { key: safeKey, windowStart, count: 1 },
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

/**
 * Rate limit sliding-window: memperhitungkan sisa jendela sebelumnya
 * agar tidak bisa dilipatgandakan tepat di batas menit.
 */
export async function consumeSlidingLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfter: number }> {
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs);
  const prevStart = new Date(windowStart.getTime() - windowMs);
  const safeKey = createHash("sha256").update(key).digest("hex").slice(0, 32);

  const [current, previous] = await Promise.all([
    prisma.rateLimit.upsert({
      where: { key_windowStart: { key: safeKey, windowStart } },
      update: { count: { increment: 1 } },
      create: { key: safeKey, windowStart, count: 1 },
    }),
    prisma.rateLimit.findUnique({
      where: { key_windowStart: { key: safeKey, windowStart: prevStart } },
    }),
  ]);

  const elapsed = now - windowStart.getTime();
  const bobotSebelumnya = 1 - elapsed / windowMs;
  const perkiraan = (previous?.count ?? 0) * bobotSebelumnya + current.count;

  return {
    allowed: perkiraan <= limit,
    retryAfter: Math.max(
      1,
      Math.ceil((windowStart.getTime() + windowMs - now) / 1000)
    ),
  };
}

/** Set cooldown untuk sebuah kunci (mis. input AI di luar konteks). */
export async function setCooldown(key: string, windowMs: number): Promise<void> {
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs);
  const safeKey = `cooldown:${createHash("sha256").update(key).digest("hex").slice(0, 32)}`;
  await prisma.rateLimit.upsert({
    where: { key_windowStart: { key: safeKey, windowStart } },
    update: { count: 1 },
    create: { key: safeKey, windowStart, count: 1 },
  });
}

/** Sisa cooldown dalam detik (0 jika tidak ada). */
export async function getCooldown(key: string, windowMs: number): Promise<number> {
  const now = Date.now();
  const safeKey = `cooldown:${createHash("sha256").update(key).digest("hex").slice(0, 32)}`;
  const row = await prisma.rateLimit.findFirst({
    where: { key: safeKey, windowStart: { gt: new Date(now - windowMs) } },
    orderBy: { windowStart: "desc" },
  });
  if (!row) return 0;
  return Math.max(1, Math.ceil((row.windowStart.getTime() + windowMs - now) / 1000));
}

export async function rateLimitResponse(
  key: string,
  limit: number,
  windowMs: number
) {
  return consumeRateLimit(key, limit, windowMs);
}
