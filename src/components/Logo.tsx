export function Logo({
  size = "md",
  withText = false,
  textClassName = "font-black uppercase tracking-tighter text-slate-900",
}: {
  size?: "sm" | "md" | "lg";
  withText?: boolean;
  textClassName?: string;
}) {
  const box =
    size === "sm" ? "w-8 h-8" : size === "lg" ? "w-12 h-12" : "w-10 h-10";
  const icon =
    size === "sm" ? "w-5 h-5" : size === "lg" ? "w-8 h-8" : "w-6 h-6";

  return (
    <span className="inline-flex items-center gap-3">
      <span
        className={`${box} bg-[#dc2626] flex items-center justify-center shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className={icon} fill="none">
          <path
            d="M 46 14 H 24 A 9 9 0 0 0 24 32 H 27.5 L 30 25.5 L 34 38.5 L 36.5 32 H 40 A 9 9 0 0 1 40 50 H 18"
            stroke="#FFFFFF"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {withText && (
        <span className={`${textClassName} text-xl`}>Sehut</span>
      )}
    </span>
  );
}
