import { notFound } from "next/navigation";
import { getCurrentUser } from "./auth";

/**
 * Admin bersifat tersembunyi: pengguna non-admin mendapat 404,
 * bukan redirect, agar keberadaan /admin tidak terlihat.
 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    notFound();
  }
  return user;
}
