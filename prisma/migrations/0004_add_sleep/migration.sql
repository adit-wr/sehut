-- Catatan tidur (tercatat pada tanggal bangun, mendukung tidur siang)
CREATE TABLE "SleepEntry" (
    "id" TEXT NOT NULL,
    "dailyLogId" TEXT NOT NULL,
    "mulai" TEXT NOT NULL,
    "bangun" TEXT NOT NULL,
    "durasiMenit" INTEGER NOT NULL,
    "tipe" TEXT NOT NULL DEFAULT 'MALAM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SleepEntry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SleepEntry_dailyLogId_idx" ON "SleepEntry"("dailyLogId");

ALTER TABLE "SleepEntry" ADD CONSTRAINT "SleepEntry_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
