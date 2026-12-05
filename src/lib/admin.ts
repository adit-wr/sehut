import { notFound } from "next/navigation";
import { getCurrentUser } from "./auth";
import { normalizeUsername } from "./security";

/**
 * Admin bersifat tersembunyi: pengguna non-admin mendapat 404,
 * bukan redirect, agar keberadaan /admin tidak terlihat.
 */
export async function isAdminUser() {
  const user = await getCurrentUser();
  const adminUsername = normalizeUsername(process.env.ADMIN_USERNAME ?? "");
  if (
    !user ||
    user.role !== "ADMIN" ||
    !adminUsername ||
    user.username !== adminUsername
  ) {
    return null;
  }
  return user;
}

export async function requireAdmin() {
  const user = await isAdminUser();
  if (!user) notFound();
  return user;
}
