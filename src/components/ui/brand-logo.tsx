import { cn } from "@/lib/utils";

export function BrandLogo({
  size = "md",
  showSubtitle = false,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}) {
  const boxSize = size === "sm" ? "h-8 w-8 rounded-lg text-xs" : size === "lg" ? "h-12 w-12 rounded-2xl text-lg" : "h-10 w-10 rounded-xl text-sm";
  const textSize = size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "relative flex shrink-0 items-center justify-center bg-[#14213D] font-extrabold tracking-tight text-white shadow-sm ring-1 ring-[#FFC83D]/30",
          boxSize
        )}
      >
        <span>30</span>
        <span className="absolute bottom-1 h-0.5 w-4 rounded-full bg-[#FFC83D]" />
      </div>
      <div className="leading-none">
        <div className={cn("font-display font-extrabold tracking-tight text-[var(--text-primary)]", textSize)}>
          MISSION <span className="text-[#D99B00] dark:text-[#FFC83D]">30</span>
        </div>
        {showSubtitle && (
          <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)]">
            30 Days. Every Task. One Mission.
          </p>
        )}
      </div>
    </div>
  );
}
