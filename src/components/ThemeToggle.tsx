"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  function toggleTheme() {
    const root = document.documentElement;
    const isDark = root.classList.toggle("dark");
    try {
      localStorage.setItem("sehut-theme", isDark ? "dark" : "light");
    } catch {
      // localStorage bisa diblokir; tema tetap berubah untuk sesi ini
    }
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Ganti tema terang/gelap"
      title="Ganti tema terang/gelap"
      className={`${
        compact
          ? "w-9 h-9 justify-center"
          : "w-full justify-between px-3 py-2 text-sm font-medium"
      } flex items-center gap-2 border border-slate-300 bg-transparent text-slate-700 hover:border-slate-900 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white dark:hover:border-white transition-colors`}
    >
      <span className={compact ? "sr-only" : "uppercase tracking-[0.12em] text-[11px]"}>
        Tema
      </span>
      <span className="relative flex items-center justify-center w-4 h-4">
        <Sun className="w-4 h-4 hidden dark:block" />
        <Moon className="w-4 h-4 block dark:hidden" />
      </span>
    </button>
  );
}
