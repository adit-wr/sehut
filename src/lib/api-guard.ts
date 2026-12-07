import { NextResponse } from "next/server";
import {
  consumeRateLimit,
  consumeSlidingLimit,
  getClientIp,
  isAllowedOrigin,
} from "./security";
import { getSession } from "./auth";

/**
 * Guard untuk semua endpoint yang mengubah data:
 * - tolak Origin lintas situs (CSRF dasar)
 * - batasi jumlah request per user (IP hanya dipakai bila belum login)
 */
/**
 * Jeda server-side antar penambahan data (tidak bisa diakali dari browser)
 * + batas harian. Kembalikan response 429 bila terlewati.
 */
export async function guardAddBurst(
  userId: string,
  opsi: { kunci: string; perHari: number }
): Promise<NextResponse | null> {
  const jeda = await consumeRateLimit(`${opsi.kunci}:jeda:${userId}`, 1, 2000);
  if (!jeda.allowed) {
    return NextResponse.json(
      { error: "Terlalu cepat. Tunggu 2 detik sebelum menambah lagi." },
      { status: 429, headers: { "Retry-After": String(jeda.retryAfter) } }
    );
  }
  const harian = await consumeRateLimit(
    `${opsi.kunci}:hari:${userId}`,
    opsi.perHari,
    24 * 60 * 60 * 1000
  );
  if (!harian.allowed) {
    return NextResponse.json(
      {
        error: `Batas harian tercapai (${opsi.perHari}). Coba lagi besok.`,
      },
      { status: 429, headers: { "Retry-After": String(harian.retryAfter) } }
    );
  }
  return null;
}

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
  const kunci = userKey ? `user:${userKey}` : `ip:${ip}`;
  const checks = [
    consumeSlidingLimit(`${options.key}:${kunci}`, limit, windowMs),
  ];
  if (userKey) {
    // Jeda minimal 2 detik antar mutasi, ditegakkan di server.
    checks.push(consumeRateLimit(`${options.key}:jeda:${kunci}`, 1, 2000));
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
