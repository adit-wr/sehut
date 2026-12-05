-- Catatan olahraga lain (selain gym)
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL,
    "dailyLogId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "durasiMenit" INTEGER NOT NULL,
    "intensitas" TEXT NOT NULL DEFAULT 'SEDANG',
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Activity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Activity_dailyLogId_idx" ON "Activity"("dailyLogId");

ALTER TABLE "Activity" ADD CONSTRAINT "Activity_dailyLogId_fkey" FOREIGN KEY ("dailyLogId") REFERENCES "DailyLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;
