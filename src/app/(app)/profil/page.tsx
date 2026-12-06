import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getEffectiveProfile } from "@/lib/effective-profile";
import { ProfileForm } from "@/components/ProfileForm";
import { GOAL_LABEL } from "@/lib/calc";

export default async function ProfilPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const efektif = await getEffectiveProfile(user.id);
  if (!efektif) {
    redirect("/onboarding");
  }
  const profile = efektif.profile;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">Profil & Target</h1>
        <p className="text-slate-600 mt-1">
          Tujuan saat ini:{" "}
          <span className="font-semibold text-emerald-700">
            {GOAL_LABEL[profile.goal as keyof typeof GOAL_LABEL] ?? profile.goal}
          </span>
          . Target kalori & makro otomatis mengikuti BB terbaru.
        </p>
      </div>
      <ProfileForm
        mode="edit"
        initialProfile={profile}
        bbEfektif={efektif.bbSaatIni}
        bbTerbaru={efektif.latestWeighIn}
      />
    </div>
  );
}
