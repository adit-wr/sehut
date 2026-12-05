import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyPassword } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { generateRecoveryCodes, hashRecoveryCode } from "@/lib/recovery";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "account-recovery",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  try {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const body = await req.json().catch(() => ({}));
    const password = String(body.password ?? "");

    const user = await prisma.user.findUnique({ where: { id: current.id } });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Password salah" },
        { status: 400 }
      );
    }

    const codes = generateRecoveryCodes();
    await prisma.$transaction([
      prisma.recoveryCode.deleteMany({ where: { userId: user.id } }),
      prisma.recoveryCode.createMany({
        data: codes.map((code) => ({
          userId: user.id,
          codeHash: hashRecoveryCode(code),
        })),
      }),
    ]);

    return NextResponse.json({ recoveryCodes: codes });
  } catch (err) {
    console.error("Buat ulang kode pemulihan error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan" },
      { status: 500 }
    );
  }
}
