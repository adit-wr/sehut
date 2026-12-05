import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_FOODS = [
  {
    nama: "Nasi Putih (Matang)",
    kaloriPer100g: 130,
    proteinPer100g: 2.7,
    karboPer100g: 28.2,
    lemakPer100g: 0.3,
    gramPerPorsi: 150,
    gramPerSdm: 15,
  },
  {
    nama: "Nasi Merah (Matang)",
    kaloriPer100g: 111,
    proteinPer100g: 2.6,
    karboPer100g: 23.0,
    lemakPer100g: 0.9,
    gramPerPorsi: 150,
    gramPerSdm: 15,
  },
  {
    nama: "Dada Ayam (Tanpa Kulit, Matang)",
    kaloriPer100g: 165,
    proteinPer100g: 31.0,
    karboPer100g: 0,
    lemakPer100g: 3.6,
    gramPerPorsi: 120,
  },
  {
    nama: "Paha Ayam (Dengan Kulit, Goreng/Panggang)",
    kaloriPer100g: 229,
    proteinPer100g: 24.0,
    karboPer100g: 0,
    lemakPer100g: 14.0,
    gramPerPorsi: 120,
  },
  {
    nama: "Telur Ayam Utuh (Rebus/Dadar)",
    kaloriPer100g: 155,
    proteinPer100g: 13.0,
    karboPer100g: 1.1,
    lemakPer100g: 11.0,
    gramPerButir: 55,
  },
  {
    nama: "Putih Telur Ayam",
    kaloriPer100g: 52,
    proteinPer100g: 11.0,
    karboPer100g: 0.7,
    lemakPer100g: 0.2,
    gramPerButir: 33,
  },
  {
    nama: "Tempe (Goreng/Kukus)",
    kaloriPer100g: 193,
    proteinPer100g: 19.0,
    karboPer100g: 9.4,
    lemakPer100g: 10.8,
    gramPerPorsi: 50,
  },
  {
    nama: "Tahu Putih",
    kaloriPer100g: 76,
    proteinPer100g: 8.0,
    karboPer100g: 1.9,
    lemakPer100g: 4.8,
    gramPerPorsi: 60,
  },
  {
    nama: "Daging Sapi Tanpa Lemak (Matang)",
    kaloriPer100g: 250,
    proteinPer100g: 26.0,
    karboPer100g: 0,
    lemakPer100g: 15.0,
    gramPerPorsi: 100,
  },
  {
    nama: "Ikan Tongkol / Tuna (Matang)",
    kaloriPer100g: 132,
    proteinPer100g: 28.0,
    karboPer100g: 0,
    lemakPer100g: 1.3,
    gramPerPorsi: 100,
  },
  {
    nama: "Ikan Lele Goreng",
    kaloriPer100g: 205,
    proteinPer100g: 18.0,
    karboPer100g: 2.0,
    lemakPer100g: 14.0,
    gramPerPorsi: 100,
  },
  {
    nama: "Oatmeal / Rolled Oats (Kering)",
    kaloriPer100g: 389,
    proteinPer100g: 16.9,
    karboPer100g: 66.3,
    lemakPer100g: 6.9,
    gramPerPorsi: 45,
    gramPerSdm: 10,
  },
  {
    nama: "Kentang Rebus",
    kaloriPer100g: 87,
    proteinPer100g: 1.9,
    karboPer100g: 20.1,
    lemakPer100g: 0.1,
    gramPerPorsi: 150,
    gramPerButir: 120,
  },
  {
    nama: "Ubi Jalar Rebus",
    kaloriPer100g: 86,
    proteinPer100g: 1.6,
    karboPer100g: 20.1,
    lemakPer100g: 0.1,
    gramPerPorsi: 150,
  },
  {
    nama: "Roti Tawar Putih",
    kaloriPer100g: 265,
    proteinPer100g: 9.0,
    karboPer100g: 49.0,
    lemakPer100g: 3.2,
    gramPerPorsi: 30, // 1 lembar
  },
  {
    nama: "Pisang Cavendish / Ambon",
    kaloriPer100g: 89,
    proteinPer100g: 1.1,
    karboPer100g: 22.8,
    lemakPer100g: 0.3,
    gramPerButir: 110,
    gramPerPorsi: 110,
  },
  {
    nama: "Susu UHT Full Cream",
    kaloriPer100g: 61,
    proteinPer100g: 3.2,
    karboPer100g: 4.8,
    lemakPer100g: 3.3,
    gramPerPorsi: 250, // 1 gelas
    gramPerSdm: 15,
  },
  {
    nama: "Susu Low Fat / Skim",
    kaloriPer100g: 42,
    proteinPer100g: 3.4,
    karboPer100g: 5.0,
    lemakPer100g: 1.0,
    gramPerPorsi: 250,
    gramPerSdm: 15,
  },
  {
    nama: "Whey Protein Powder",
    kaloriPer100g: 390,
    proteinPer100g: 78.0,
    karboPer100g: 8.0,
    lemakPer100g: 5.0,
    gramPerPorsi: 32, // 1 scoop
    gramPerSdm: 10,
  },
  {
    nama: "Selai Kacang (Peanut Butter)",
    kaloriPer100g: 588,
    proteinPer100g: 25.0,
    karboPer100g: 20.0,
    lemakPer100g: 50.0,
    gramPerSdm: 16,
    gramPerPorsi: 32,
  },
  {
    nama: "Minyak Goreng / Zaitun",
    kaloriPer100g: 884,
    proteinPer100g: 0,
    karboPer100g: 0,
    lemakPer100g: 100.0,
    gramPerSdm: 14,
  },
  {
    nama: "Brokoli / Sayur Hijau Rebus",
    kaloriPer100g: 35,
    proteinPer100g: 2.4,
    karboPer100g: 7.2,
    lemakPer100g: 0.4,
    gramPerPorsi: 100,
  },
  {
    nama: "Mie Instan Goreng (1 Bungkus ~85g)",
    kaloriPer100g: 459,
    proteinPer100g: 9.4,
    karboPer100g: 63.5,
    lemakPer100g: 18.8,
    gramPerPorsi: 85,
  },
];

async function main() {
  console.log("Seeding makanan Indonesia umum...");
  for (const food of SEED_FOODS) {
    const existing = await prisma.food.findFirst({
      where: {
        ownerId: null,
        nama: food.nama,
      },
    });
    if (!existing) {
      await prisma.food.create({
        data: {
          ...food,
          ownerId: null,
          isCustom: false,
        },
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
