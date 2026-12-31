import { cn } from "@/lib/utils";
import type { Subject, Locale } from "@/types/database";

export function SubjectBadge({
  subject,
  locale,
  className,
}: {
  subject: Pick<Subject, "name_ar" | "name_en" | "color_hex" | "badge_bg_hex"> | null | undefined;
  locale: Locale;
  className?: string;
}) {
  if (!subject) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        className
      )}
      style={{
        backgroundColor: `${subject.color_hex}18`,
        color: subject.color_hex,
      }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: subject.color_hex }}
      />
      {locale === "ar" ? subject.name_ar : subject.name_en}
    </span>
  );
}

export function StatusPill({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        className
      )}
    >
      {children}
    </span>
  );
}
