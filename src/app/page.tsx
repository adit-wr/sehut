export const instant = false;

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (!user.profile) {
    redirect("/onboarding");
  }
  redirect("/dashboard");
}
