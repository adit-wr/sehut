import { notFound } from "next/navigation";
import { getCurrentUser } from "./auth";
import { normalizeUsername } from "./security";

/**
 * Admin bersifat tersembunyi: pengguna non-admin mendapat 404,
 * bukan redirect, agar keberadaan /admin tidak terlihat.
 */
export async function isAdminUser() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return null;
  }
  return user;
}

/**
 * Super admin adalah akun admin utama yang username-nya diatur
 * lewat environment variable ADMIN_USERNAME. Hanya super admin yang
 * boleh mengubah role admin lain atau memaksa logout.
 */
export async function isSuperAdmin() {
  const user = await isAdminUser();
  const adminUsername = normalizeUsername(process.env.ADMIN_USERNAME ?? "");
  if (!user || !adminUsername || user.username !== adminUsername) {
    return null;
  }
  return user;
}

export async function requireAdmin() {
  const user = await isAdminUser();
  if (!user) notFound();
  return user;
}
