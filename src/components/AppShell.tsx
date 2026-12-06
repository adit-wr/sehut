"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  LogOut,
  Loader2,
  Menu,
  Settings2,
  Shield,
  ShieldCheck,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "./Logo";
import { menuAktif, susunMenu } from "@/lib/nav";

function LinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 className="w-3.5 h-3.5 animate-spin ml-auto" />;
}

const baseNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: ChartNoAxesCombined },
  { href: "/log", label: "Log Harian", icon: CalendarDays },
  { href: "/profil", label: "Profil & Target", icon: Settings2 },
  { href: "/akun", label: "Akun & Keamanan", icon: ShieldCheck },
];

export function AppShell({
  children,
  name,
  username,
  isAdmin,
}: {
  children: React.ReactNode;
  name: string;
  username: string;
  isAdmin: boolean;
}) {
  // Admin ditaruh paling akhir (05) agar Dashboard tetap jadi halaman pertama
  const navItems = susunMenu(
    baseNavItems,
    isAdmin ? { href: "/admin", label: "Admin", icon: Shield } : null
  );
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="h-dvh overflow-hidden flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-50">
      <aside
        className={`${
          open ? "flex" : "hidden"
        } lg:flex flex-col bg-white border-r-2 border-slate-900 dark:border-slate-200 p-5 z-40 w-64 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:overflow-y-auto`}
      >
        <div className="flex items-center justify-between mb-10">
          <Link href="/dashboard" aria-label="Sehut">
            <Logo withText />
          </Link>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-1.5 hover:bg-slate-100 dark:hover:bg-slate-100"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400 mb-3">
          Navigasi
        </p>
        <nav className="space-y-0 flex-1">
          {navItems.map((item, index) => {
            const active = menuAktif(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch
                onClick={() => setOpen(false)}
                className={`group flex items-center gap-3 px-3 py-3 border-t border-slate-200 last:border-b text-[13px] font-bold uppercase tracking-[0.08em] transition-colors ${
                  active
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-600 dark:hover:text-slate-900"
                }`}
              >
                <span
                  className={`text-[10px] w-4 ${
                    active ? "text-white/70" : "text-slate-400"
                  }`}
                >
                  0{index + 1}
                </span>
                <Icon className="w-4 h-4" />
                {item.label}
                <LinkPending />
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 pt-5 border-t-2 border-slate-900 dark:border-slate-200 space-y-3">
          <div className="mb-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400 mb-1">
              Akun
            </p>
            <p className="text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-slate-900 truncate">
              {name}
            </p>
            <p className="text-[11px] text-slate-500 truncate">@{username}</p>
          </div>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 hover:bg-red-50 hover:text-red-700 transition disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {open && (
        <button
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setOpen(false)}
          aria-label="Tutup menu"
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col min-h-0">
        <header className="lg:hidden shrink-0 z-30 flex items-center justify-between px-4 py-3 bg-white border-b-2 border-slate-900 dark:border-slate-200">
          <button
            onClick={() => setOpen(true)}
            className="p-2 border border-slate-300"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Logo size="sm" withText textClassName="text-lg font-black uppercase tracking-tighter text-slate-900" />
          <ThemeToggle compact />
        </header>
        <main className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8 w-full">
          <div className="max-w-6xl mx-auto w-full">
          {children}
          </div>
        </main>
      </div>
    </div>
  );
}
