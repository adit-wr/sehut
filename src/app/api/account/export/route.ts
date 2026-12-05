import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      username: true,
      name: true,
      createdAt: true,
      profile: true,
      weighIns: { orderBy: { tanggal: "asc" } },
      dailyLogs: {
        orderBy: { tanggal: "asc" },
        include: {
          entries: { orderBy: { createdAt: "asc" } },
          sleeps: { orderBy: { mulai: "asc" } },
          activities: { orderBy: { createdAt: "asc" } },
        },
      },
    },
  });

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sehut-export-${user.username}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
