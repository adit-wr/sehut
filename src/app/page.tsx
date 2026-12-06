import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isSuperAdminName } from "@/lib/admin";
import { LandingPage } from "@/components/LandingPage";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    if (isSuperAdminName(user.username)) {
      redirect("/superadmin");
    }
    if (user.role === "ADMIN") {
      redirect("/admin");
    }
    if (!user.profile) {
      redirect("/onboarding");
    }
    redirect("/dashboard");
  }
  return <LandingPage />;
}
