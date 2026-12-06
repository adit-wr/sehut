import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";

export async function POST(req: Request) {
  const guardError = await guardMutation(req, {
    key: "auth-logout",
    limit: 10,
    windowMs: 60 * 1000,
  });
  if (guardError) return guardError;

  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
