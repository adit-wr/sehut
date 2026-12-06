import type { LucideIcon } from "lucide-react";

/**
 * Header kartu yang seragam di seluruh aplikasi (gaya Swiss):
 * blok ikon merah, judul uppercase, subjudul kecil, aksi di kanan.
 */
export function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-10 h-10 shrink-0 bg-emerald-600 text-white flex items-center justify-center">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-900">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}
