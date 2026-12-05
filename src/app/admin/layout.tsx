import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AdminLogout } from "@/components/AdminLogout";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  const isSuper =
    (process.env.ADMIN_USERNAME ?? "").trim().toLowerCase() === admin.username;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 bg-white border-b-2 border-slate-900 dark:border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="w-9 h-9 bg-emerald-600 text-white flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </span>
            <span>
              <span className="block font-black uppercase tracking-tight text-slate-900 leading-none">
                Sehut Admin
              </span>
              <span className="block text-[10px] uppercase tracking-[0.22em] text-slate-400 mt-1">
                {isSuper ? "Super admin" : "Admin"} · Control panel
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600 hover:border-slate-900 hover:text-slate-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali
            </Link>
            <ThemeToggle compact />
            <AdminLogout />
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4 sm:p-6">{children}</main>
    </div>
  );
}
