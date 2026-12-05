-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tinggiCm" REAL NOT NULL,
    "bbAwalKg" REAL NOT NULL,
    "umur" INTEGER NOT NULL,
    "jenisKelamin" TEXT NOT NULL,
    "aktivitasLevel" TEXT NOT NULL,
    "goal" TEXT NOT NULL DEFAULT 'BULKING',
    "targetSurplusKkal" INTEGER NOT NULL DEFAULT 300,
    "targetKalori" INTEGER NOT NULL,
    "targetProteinG" INTEGER NOT NULL,
    "targetKarboG" INTEGER NOT NULL,
    "targetLemakG" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Food" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "ownerId" TEXT,
    "nama" TEXT NOT NULL,
    "kaloriPer100g" REAL NOT NULL,
    "proteinPer100g" REAL NOT NULL,
    "karboPer100g" REAL NOT NULL,
    "lemakPer100g" REAL NOT NULL,
    "gramPerPorsi" REAL,
    "gramPerButir" REAL,
    "gramPerSdm" REAL,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Food_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DailyLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tanggal" TEXT NOT NULL,
    "isGym" BOOLEAN NOT NULL DEFAULT false,
    "catatanWorkout" TEXT,
    "catatan" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DailyLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FoodEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dailyLogId" TEXT NOT NULL,
    "foodId" TEXT,
    "jenisMakan" TEXT NOT NULL,
    "namaSnapshot" TEXT NOT NULL,
    "jumlah" REAL NOT NULL,
    "satuan" TEXT NOT NULL,
    "gramDihitung" REAL NOT NULL,
    "kalori" REAL NOT NULL,
    "protein" REAL NOT NULL,
    "karbo" REAL NOT NULL,
    "lemak" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FoodEntry_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FoodEntry_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WeighIn" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "dailyLogId" TEXT,
    "tanggal" TEXT NOT NULL,
    "bbKg" REAL NOT NULL,
    "catatan" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WeighIn_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WeighIn_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");

-- CreateIndex
CREATE INDEX "Food_ownerId_idx" ON "Food"("ownerId");

-- CreateIndex
CREATE INDEX "Food_nama_idx" ON "Food"("nama");

-- CreateIndex
CREATE INDEX "DailyLog_userId_tanggal_idx" ON "DailyLog"("userId", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "DailyLog_userId_tanggal_key" ON "DailyLog"("userId", "tanggal");

-- CreateIndex
CREATE INDEX "FoodEntry_dailyLogId_idx" ON "FoodEntry"("dailyLogId");

-- CreateIndex
CREATE UNIQUE INDEX "WeighIn_dailyLogId_key" ON "WeighIn"("dailyLogId");

-- CreateIndex
CREATE INDEX "WeighIn_userId_tanggal_idx" ON "WeighIn"("userId", "tanggal");

-- CreateIndex
CREATE UNIQUE INDEX "WeighIn_userId_tanggal_key" ON "WeighIn"("userId", "tanggal");
