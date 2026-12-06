import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getEffectiveProfile } from "@/lib/effective-profile";
import { getUserToday } from "@/lib/timezone";
import { DailyLogClient } from "@/components/DailyLogClient";

export default async function LogPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const efektif = await getEffectiveProfile(user.id);
  if (!efektif) redirect("/onboarding");

  const tanggal = await getUserToday();
  const log = await prisma.dailyLog.findUnique({
    where: { userId_tanggal: { userId: user.id, tanggal } },
    include: {
      entries: { orderBy: { createdAt: "asc" } },
      sleeps: { orderBy: { mulai: "asc" } },
      activities: { orderBy: { createdAt: "asc" } },
      weighIn: true,
    },
  });

  return (
    <DailyLogClient
      initialTanggal={tanggal}
      initialLog={log}
      targetKalori={efektif.target.targetKalori}
      targetProteinG={efektif.target.targetProteinG}
      targetKarboG={efektif.target.targetKarboG}
      targetLemakG={efektif.target.targetLemakG}
    />
  );
}
