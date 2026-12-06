import { prisma } from "./db";

/**
 * Kolom pelacakan login ditambahkan sekali per instance (idempotent, 2 statement).
 * Bukan DDL startup penuh: hanya dijalankan saat benar-benar dipakai.
 */
let siap: Promise<void> | null = null;

async function siapkan() {
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3)`
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastSeenAt" TIMESTAMP(3)`
  );
}

export function pastikanKolomLogin(): Promise<void> {
  if (!siap) {
    siap = siapkan().catch((err) => {
      siap = null;
      throw err;
    });
  }
  return siap;
}

export async function catatLogin(userId: string): Promise<void> {
  try {
    await pastikanKolomLogin();
    const now = new Date();
    await prisma.$executeRaw`UPDATE "User" SET "lastLoginAt" = ${now}, "lastSeenAt" = ${now} WHERE "id" = ${userId}`;
  } catch (err) {
    console.error("[session] gagal mencatat login:", err);
  }
}

// Throttle: maksimal 1 update lastSeenAt per 5 menit per user per instance
const sentuhTerakhir = new Map<string, number>();

export function sentuhAktif(userId: string): void {
  const now = Date.now();
  const last = sentuhTerakhir.get(userId) ?? 0;
  if (now - last < 5 * 60 * 1000) return;
  sentuhTerakhir.set(userId, now);
  pastikanKolomLogin()
    .then(() =>
      prisma.$executeRaw`UPDATE "User" SET "lastSeenAt" = ${new Date()} WHERE "id" = ${userId}`
    )
    .catch(() => {
      sentuhTerakhir.delete(userId);
    });
}

export const ONLINE_WINDOW_MS = 5 * 60 * 1000;
