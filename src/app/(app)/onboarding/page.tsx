import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProfileForm } from "@/components/ProfileForm";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
  });
  if (profile) {
    redirect("/dashboard");
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">Selamat datang, {user.name || user.username}!</h1>
        <p className="text-slate-600 mt-1">
          Sebelum mulai, isi data tubuh dan tujuan program Anda. Sistem akan
          menghitung target kalori & makro harian sebagai titik awal.
        </p>
      </div>
      <ProfileForm mode="onboarding" />
    </div>
  );
}
