import { prisma } from "./db";
import { SEED_FOODS } from "./seed-foods";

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
  `CREATE TABLE IF NOT EXISTS "Food" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT,
    "nama" TEXT NOT NULL,
    "kaloriPer100g" DOUBLE PRECISION NOT NULL,
    "proteinPer100g" DOUBLE PRECISION NOT NULL,
    "karboPer100g" DOUBLE PRECISION NOT NULL,
    "lemakPer100g" DOUBLE PRECISION NOT NULL,
    "gramPerPorsi" DOUBLE PRECISION,
    "gramPerButir" DOUBLE PRECISION,
    "gramPerSdm" DOUBLE PRECISION,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Food_pkey" PRIMARY KEY ("id")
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
    "foodId" TEXT,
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

  // Kolom yang mungkin belum ada pada database lama
  `ALTER TABLE "Profile" ADD COLUMN IF NOT EXISTS "tanggalLahir" TEXT`,
  `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL DEFAULT ''`,

  // Index & unique constraint
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Profile_userId_key" ON "Profile"("userId")`,
  `CREATE INDEX IF NOT EXISTS "Food_ownerId_idx" ON "Food"("ownerId")`,
  `CREATE INDEX IF NOT EXISTS "Food_nama_idx" ON "Food"("nama")`,
  `CREATE INDEX IF NOT EXISTS "DailyLog_userId_tanggal_idx" ON "DailyLog"("userId", "tanggal")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "DailyLog_userId_tanggal_key" ON "DailyLog"("userId", "tanggal")`,
  `CREATE INDEX IF NOT EXISTS "FoodEntry_dailyLogId_idx" ON "FoodEntry"("dailyLogId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "WeighIn_dailyLogId_key" ON "WeighIn"("dailyLogId")`,
  `CREATE INDEX IF NOT EXISTS "WeighIn_userId_tanggal_idx" ON "WeighIn"("userId", "tanggal")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "WeighIn_userId_tanggal_key" ON "WeighIn"("userId", "tanggal")`,
  `CREATE INDEX IF NOT EXISTS "RateLimit_windowStart_idx" ON "RateLimit"("windowStart")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "RateLimit_key_windowStart_key" ON "RateLimit"("key", "windowStart")`,

  // Foreign key (dibungkus DO block karena tidak ada IF NOT EXISTS)
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Profile_userId_fkey') THEN
      ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
  END $$`,
  `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Food_ownerId_fkey') THEN
      ALTER TABLE "Food" ADD CONSTRAINT "Food_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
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
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FoodEntry_foodId_fkey') THEN
      ALTER TABLE "FoodEntry" ADD CONSTRAINT "FoodEntry_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE SET NULL ON UPDATE CASCADE;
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

  // Isi pustaka makanan bawaan bila belum ada
  const jumlahMakananGlobal = await prisma.food.count({ where: { ownerId: null } });
  if (jumlahMakananGlobal === 0) {
    await prisma.food.createMany({
      data: SEED_FOODS.map((food) => ({
        ...food,
        ownerId: null,
        isCustom: false,
      })),
    });
  }
}

export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = run().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}
