export const instant = false;

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ProfileForm } from "@/components/ProfileForm";
import { GOAL_LABEL } from "@/lib/calc";

export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
  });
  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Profil & Target</h1>
        <p className="text-slate-600 mt-1">
          Tujuan saat ini:{" "}
          <span className="font-semibold text-emerald-700">
            {GOAL_LABEL[profile.goal as keyof typeof GOAL_LABEL] ?? profile.goal}
          </span>
          . Ubah data kapan saja bila BB berubah signifikan.
        </p>
      </div>
      <ProfileForm mode="edit" initialProfile={profile} />
    </div>
  );
}
