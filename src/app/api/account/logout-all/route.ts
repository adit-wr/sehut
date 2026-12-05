import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "account-logout-all",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
    await clearSessionCookie();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Logout semua error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}
