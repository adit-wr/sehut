import { prisma } from "./db";

export function isGymActivityName(nama: string): boolean {
  return nama.trim().toLowerCase() === "gym";
}

/**
 * Menyelaraskan flag lama DailyLog.isGym / catatanWorkout dengan aktivitas
 * olahraga bernama "Gym". Dipanggil hanya saat aktivitas gym dibuat,
 * diubah, dipindah, atau dihapus.
 */
export async function syncDailyLogGym(dailyLogId: string): Promise<void> {
  const [log, gymActivities] = await Promise.all([
    prisma.dailyLog.findUnique({
      where: { id: dailyLogId },
      select: { catatanWorkout: true },
    }),
    prisma.activity.findMany({
      where: {
        dailyLogId,
        nama: { equals: "Gym", mode: "insensitive" },
      },
      orderBy: { createdAt: "asc" },
      select: { catatan: true },
    }),
  ]);

  const catatanWorkout =
    gymActivities.find((a) => a.catatan)?.catatan ??
    (gymActivities.length > 0 ? (log?.catatanWorkout ?? null) : null);

  await prisma.dailyLog.update({
    where: { id: dailyLogId },
    data: {
      isGym: gymActivities.length > 0,
      catatanWorkout,
    },
  });
}
