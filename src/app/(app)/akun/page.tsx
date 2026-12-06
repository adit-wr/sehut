import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AccountSecurity } from "@/components/AccountSecurity";

export default async function AkunPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-black uppercase tracking-tight text-slate-900">Akun & Keamanan</h1>
        <p className="text-slate-600 mt-1">
          Masuk sebagai <span className="font-semibold">@{user.username}</span>.
          Kelola password, data, dan akun Anda di sini.
        </p>
      </div>
      <AccountSecurity username={user.username} />
    </div>
  );
}
