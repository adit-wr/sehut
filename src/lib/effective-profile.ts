import { prisma } from "./db";
import {
  hitungTargetNutrisi,
  normalizeAktivitasLevel,
  type GoalType,
} from "./calc";

/**
 * Profil efektif: berat badan mengikuti timbangan TERBARU (bukan BB awal),
 * lalu target kalori & makro dihitung ulang otomatis dari BB tersebut.
 * BB awal onboarding tetap disimpan sebagai riwayat.
 */
export async function getEffectiveProfile(userId: string) {
  const [profile, latestWeighIn] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.weighIn.findFirst({
      where: { userId },
      orderBy: { tanggal: "desc" },
    }),
  ]);

  if (!profile) return null;

  const bbSaatIni = latestWeighIn?.bbKg ?? profile.bbAwalKg;
  const target = hitungTargetNutrisi({
    tinggiCm: profile.tinggiCm,
    bbKg: bbSaatIni,
    umur: profile.umur,
    jenisKelamin: profile.jenisKelamin as "L" | "P",
    aktivitasLevel: normalizeAktivitasLevel(profile.aktivitasLevel),
    goal: profile.goal as GoalType,
    surplusKkal: profile.targetSurplusKkal,
  });

  return { profile, bbSaatIni, latestWeighIn, target };
}
