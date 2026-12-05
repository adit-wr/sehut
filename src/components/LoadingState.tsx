import { Logo } from "./Logo";

/**
 * Indikator loading yang seragam di semua menu:
 * logo Sehut + label + garis progres bergaya Swiss.
 */
export function LoadingState({
  label = "Memuat",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 text-slate-500 ${
        compact ? "py-10" : "py-24 min-h-[40vh]"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <Logo size={compact ? "sm" : "md"} />
        <span className="text-xs font-bold uppercase tracking-[0.22em]">
          {label}
        </span>
      </div>
      <div className="w-40 h-1 bg-slate-200 overflow-hidden">
        <div className="h-full w-1/2 bg-emerald-600 animate-[sehut-loading_1.1s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}
