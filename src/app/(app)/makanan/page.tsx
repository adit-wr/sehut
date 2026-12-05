export const instant = false;

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { FoodLibrary } from "@/components/FoodLibrary";

export default async function MakananPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const foods = await prisma.food.findMany({
    where: { OR: [{ ownerId: null }, { ownerId: user.id }] },
    orderBy: [{ isCustom: "asc" }, { nama: "asc" }],
    take: 300,
  });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Pustaka Makanan</h1>
        <p className="text-slate-600 mt-1">
          Data nutrisi per 100 gram. Makanan bawaan siap dipakai; Anda juga bisa
          menambah makanan sendiri atau meminta bantuan estimasi Gemini AI.
        </p>
      </div>
      <FoodLibrary initialFoods={foods} />
    </div>
  );
}
