"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CalendarDays,
  ChartNoAxesCombined,
  Dumbbell,
  LogOut,
  Menu,
  Settings2,
  UtensilsCrossed,
  X,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: ChartNoAxesCombined },
  { href: "/log", label: "Log Harian", icon: CalendarDays },
  { href: "/makanan", label: "Pustaka Makanan", icon: UtensilsCrossed },
  { href: "/profil", label: "Profil & Target", icon: Settings2 },
];

export function AppShell({
  children,
  userName,
  userEmail,
  hasProfile,
}: {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  hasProfile: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  if (!hasProfile && pathname !== "/onboarding") {
    // Server-side redirect ditangani di (app)/layout.tsx
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      <aside
        className={`${
          open ? "block" : "hidden"
        } lg:flex lg:w-64 flex-col bg-white border-r border-slate-200 p-4 fixed inset-y-0 left-0 z-40 w-64 lg:static lg:translate-x-0`}
      >
        <div className="flex items-center justify-between mb-7">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Dumbbell className="w-5 h-5" />
            </span>
            <span className="font-bold text-lg tracking-tight text-slate-900">
              Sehut
            </span>
          </Link>
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1 flex-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-slate-200">
          <div className="mb-3 px-2">
            <p className="text-sm font-semibold text-slate-800 truncate">
              {userName}
            </p>
            <p className="text-xs text-slate-500 truncate">{userEmail}</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-600 hover:bg-red-50 hover:text-red-600 transition disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {open && (
        <button
          className="lg:hidden fixed inset-0 bg-black/30 z-30"
          onClick={() => setOpen(false)}
          aria-label="Tutup menu"
        />
      )}

      <div className="flex-1 min-w-0">
        <header className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
          <button
            onClick={() => setOpen(true)}
            className="p-2 rounded-lg border border-slate-200"
            aria-label="Buka menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-slate-900">Sehut</span>
          <div className="w-9" />
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
