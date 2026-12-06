import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AdminLogout } from "@/components/AdminLogout";
import { Logo } from "@/components/Logo";

export function AdminHeader({
  roleLabel,
  backHref,
}: {
  roleLabel: "SUPER ADMIN" | "ADMIN";
  backHref?: string;
}) {
  const isSuper = roleLabel === "SUPER ADMIN";
  return (
    <header className="sticky top-0 z-30 bg-white border-b-2 border-slate-900 dark:border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <Link
          href={isSuper ? "/superadmin" : "/admin"}
          className="flex items-center gap-3"
        >
          <Logo size="sm" />
          <span>
            <span className="block font-black uppercase tracking-tight text-slate-900 leading-none">
              Sehut {isSuper ? "Super Admin" : "Admin"}
            </span>
            <span className="block text-[10px] uppercase tracking-[0.22em] text-slate-400 mt-1">
              {roleLabel} · Control panel
            </span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {backHref && (
            <Link
              href={backHref}
              className="flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600 hover:border-slate-900 hover:text-slate-900"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali
            </Link>
          )}
          <ThemeToggle compact />
          <AdminLogout />
        </div>
      </div>
    </header>
  );
}
