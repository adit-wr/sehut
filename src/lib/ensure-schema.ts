import { prisma } from "./db";

/**
 * Menyelaraskan skema database saat server start (idempotent).
 * Ini menjaga aplikasi tetap cocok dengan database yang benar-benar dipakai
 * runtime, tanpa bergantung pada langkah migrasi di pipeline deploy.
 */
const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "Profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tinggiCm" DOUBLE PRECISION NOT NULL,
    "bbAwalKg" DOUBLE PRECISION NOT NULL,
    "umur" INTEGER NOT NULL,
    "tanggalLahir" TEXT,
    "jenisKelamin" TEXT NOT NULL,
    "aktivitasLevel" TEXT NOT NULL,
    "goal" TEXT NOT NULL DEFAULT 'BULKING',
    "targetSurplusKkal" INTEGER NOT NULL DEFAULT 300,
    "targetKalori" INTEGER NOT NULL,
    "targetProteinG" INTEGER NOT NULL,
    "targetKarboG" INTEGER NOT NULL,
    "targetLemakG" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "DailyLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tanggal" TEXT NOT NULL,
    "isGym" BOOLEAN NOT NULL DEFAULT false,
    "catatanWorkout" TEXT,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DailyLog_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "FoodEntry" (
    "id" TEXT NOT NULL,
    "dailyLogId" TEXT NOT NULL,
    "jenisMakan" TEXT NOT NULL,
    "namaSnapshot" TEXT NOT NULL,
    "jumlah" DOUBLE PRECISION NOT NULL,
    "satuan" TEXT NOT NULL,
    "gramDihitung" DOUBLE PRECISION NOT NULL,
    "kalori" DOUBLE PRECISION NOT NULL,
    "protein" DOUBLE PRECISION NOT NULL,
    "karbo" DOUBLE PRECISION NOT NULL,
    "lemak" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FoodEntry_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "WeighIn" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyLogId" TEXT,
    "tanggal" TEXT NOT NULL,
    "bbKg" DOUBLE PRECISION NOT NULL,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WeighIn_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "RateLimit" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "RecoveryCode" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RecoveryCode_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "Activity" (
    "id" TEXT NOT NULL,
    "dailyLogId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "durasiMenit" INTEGER NOT NULL,
    "intensitas" TEXT NOT NULL DEFAULT 'SEDANG',
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "SleepEntry" (
    "id" TEXT NOT NULL,
    "dailyLogId" TEXT NOT NULL,
    "mulai" TEXT NOT NULL,
    "bangun" TEXT NOT NULL,
    "durasiMenit" INTEGER NOT NULL,
    "tipe" TEXT NOT NULL DEFAULT 'MALAM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SleepEntry_pkey" PRIMARY KEY ("id")
  )`,

  // Kolom yang mungkin belum ada pada database lama
  `ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "tanggalLahir" TEXT`,
  `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT ''`,
  `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'USER'`,
  `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 0`,

  // Bersihkan sisa pustaka makanan (fitur sudah dihapus)
  `ALTER TABLE "FoodEntry" DROP CONSTRAINT IF EXISTS "FoodEntry_foodId_fkey"`,
  `DROP INDEX IF EXISTS "FoodEntry_foodId_idx"`,
  `ALTER TABLE "FoodEntry" DROP COLUMN IF EXISTS "foodId"`,
  `DROP TABLE IF EXISTS "Food"`,

  // Index & unique constraint
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Profile_userId_key" ON "Profile"("userId")`,
  `CREATE INDEX IF NOT EXISTS "DailyLog_userId_tanggal_idx" ON "DailyLog"("userId", "tanggal")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "DailyLog_userId_tanggal_key" ON "DailyLog"("userId", "tanggal")`,
  `CREATE INDEX IF NOT EXISTS "FoodEntry_dailyLogId_idx" ON "FoodEntry"("dailyLogId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "WeighIn_dailyLogId_key" ON "WeighIn"("dailyLogId")`,
  `CREATE INDEX IF NOT EXISTS "WeighIn_userId_tanggal_idx" ON "WeighIn"("userId", "tanggal")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "WeighIn_userId_tanggal_key" ON "WeighIn"("userId", "tanggal")`,
  `CREATE INDEX IF NOT EXISTS "RateLimit_windowStart_idx" ON "RateLimit"("windowStart")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "RateLimit_key_windowStart_key" ON "RateLimit"("key", "windowStart")`,
  `CREATE INDEX IF NOT EXISTS "SleepEntry_dailyLogId_idx" ON "SleepEntry"("dailyLogId")`,
  `CREATE INDEX IF NOT EXISTS "Activity_dailyLogId_idx" ON "Activity"("dailyLogId")`,
  `CREATE INDEX IF NOT EXISTS "RecoveryCode_userId_idx" ON "RecoveryCode"("userId")`,
  `CREATE INDEX IF NOT EXISTS "AdminAuditLog_adminId_idx" ON "AdminAuditLog"("adminId")`,
  `CREATE INDEX IF NOT EXISTS "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt")`,

  // Foreign key (dibungkus DO block karena tidak ada IF NOT EXISTS)
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Profile_userId_fkey') THEN
      ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DailyLog_userId_fkey') THEN
      ALTER TABLE "DailyLog" ADD CONSTRAINT "DailyLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FoodEntry_dailyLogId_fkey') THEN
      ALTER TABLE "FoodEntry" ADD CONSTRAINT "FoodEntry_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WeighIn_userId_fkey') THEN
      ALTER TABLE "WeighIn" ADD CONSTRAINT "WeighIn_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'WeighIn_dailyLogId_fkey') THEN
      ALTER TABLE "WeighIn" ADD CONSTRAINT "WeighIn_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SleepEntry_dailyLogId_fkey') THEN
      ALTER TABLE "SleepEntry" ADD CONSTRAINT "SleepEntry_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecoveryCode_userId_fkey') THEN
      ALTER TABLE "RecoveryCode" ADD CONSTRAINT "RecoveryCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Activity_dailyLogId_fkey') THEN
      ALTER TABLE "Activity" ADD CONSTRAINT "Activity_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
];

let schemaReady: Promise<void> | null = null;

async function run(): Promise<void> {
  for (const statement of DDL) {
    try {
      await prisma.$executeRawUnsafe(statement);
    } catch (err) {
      // Abaikan error karena statement paralel dari instance lain (sudah ada)
      const message = err instanceof Error ? err.message : String(err);
      if (
        !message.includes("already exists") &&
        !message.includes("duplicate key value")
      ) {
        throw err;
      }
    }
  }
}

async function migrasiGymLama(): Promise<void> {
  // Hari gym lama (sebelum gym digabung ke aktivitas) jadi aktivitas "Gym"
  const logGymLama = await prisma.dailyLog.findMany({
    where: {
      isGym: true,
      activities: { none: { nama: { equals: "Gym", mode: "insensitive" } } },
    },
    select: { id: true, catatanWorkout: true },
  });
  for (const log of logGymLama) {
    await prisma.activity.create({
      data: {
        dailyLogId: log.id,
        nama: "Gym",
        durasiMenit: 0,
        intensitas: "SEDANG",
        catatan: log.catatanWorkout,
      },
    });
  }
}

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = run()
      .then(migrasiGymLama)
      .catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}
