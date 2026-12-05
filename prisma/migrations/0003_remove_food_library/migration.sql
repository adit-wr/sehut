-- Hapus pustaka makanan: makanan kini diinput manual di log harian
ALTER TABLE "FoodEntry" DROP CONSTRAINT IF EXISTS "FoodEntry_foodId_fkey";
DROP INDEX IF EXISTS "FoodEntry_foodId_idx";
ALTER TABLE "FoodEntry" DROP COLUMN IF EXISTS "foodId";
DROP TABLE IF EXISTS "Food";
