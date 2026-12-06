import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

/**
 * Saran asupan dari riwayat milik user sendiri (menghemat kuota AI).
 */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 60);

  const rows = await prisma.foodEntry.findMany({
    where: {
      dailyLog: { userId: user.id },
      ...(q ? { namaSnapshot: { contains: q, mode: "insensitive" as const } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      namaSnapshot: true,
      kalori: true,
      protein: true,
      karbo: true,
      lemak: true,
    },
  });

  const seen = new Set<string>();
  const items: typeof rows = [];
  for (const row of rows) {
    const key = row.namaSnapshot.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(row);
    if (items.length >= 6) break;
  }

  return NextResponse.json({ items });
}
