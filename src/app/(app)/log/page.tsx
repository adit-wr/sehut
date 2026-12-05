import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserToday } from "@/lib/timezone";
import { DailyLogClient } from "@/components/DailyLogClient";

export default async function LogPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
  });
  if (!profile) redirect("/onboarding");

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
      targetKalori={profile.targetKalori}
      targetProteinG={profile.targetProteinG}
    />
  );
}
