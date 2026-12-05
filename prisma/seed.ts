import { PrismaClient } from "@prisma/client";
import { SEED_FOODS } from "../src/lib/seed-foods";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding makanan Indonesia umum...");
  for (const food of SEED_FOODS) {
    const existing = await prisma.food.findFirst({
      where: { ownerId: null, nama: food.nama },
    });
    if (!existing) {
      await prisma.food.create({
        data: { ...food, ownerId: null, isCustom: false },
      });
    }
  }
  console.log(`Seed selesai: ${SEED_FOODS.length} item makanan dicek/ditambahkan.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
