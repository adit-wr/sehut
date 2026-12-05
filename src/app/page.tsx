import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LandingPage } from "@/components/LandingPage";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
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
