-- Konversi level aktivitas lama ke level baru (nilai MAKSIMAL rentang lama)
UPDATE "Profile" SET "aktivitasLevel" = 'JARANG_DUDUK' WHERE "aktivitasLevel" = 'SEDENTARY';
UPDATE "Profile" SET "aktivitasLevel" = 'LATIHAN_3X' WHERE "aktivitasLevel" = 'LIGHT';      -- 1-3x -> 3x
UPDATE "Profile" SET "aktivitasLevel" = 'LATIHAN_5X' WHERE "aktivitasLevel" = 'MODERATE';   -- 3-5x -> 5x
UPDATE "Profile" SET "aktivitasLevel" = 'LATIHAN_7X' WHERE "aktivitasLevel" = 'ACTIVE';     -- 6-7x -> 7x
UPDATE "Profile" SET "aktivitasLevel" = 'INTENS_FISIK' WHERE "aktivitasLevel" = 'VERY_ACTIVE';
