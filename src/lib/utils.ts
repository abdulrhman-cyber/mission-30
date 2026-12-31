import type { Locale, StudentPlanDay, Subject, SubjectProgress, Task } from "@/types/database";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Calculates the real calendar date for a dynamic relative plan day.
 * Never relies on fixed calendar dates from the source schedule.
 */
export function getRelativeDayDate(startDateIso: string, dayNumber: number): Date {
  const parts = startDateIso.split("-").map(Number);
  const year = parts[0] ?? 2026;
  const month = (parts[1] ?? 1) - 1;
  const day = parts[2] ?? 1;
  const date = new Date(year, month, day);
  date.setDate(date.getDate() + Math.max(0, dayNumber - 1));
  return date;
}

export function formatRelativeDate(startDateIso: string, dayNumber: number, locale: Locale): string {
  const date = getRelativeDayDate(startDateIso, dayNumber);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatDayNumber(day: number): string {
  return String(day).padStart(2, "0");
}

export function computeProgressMetrics(
  tasks: Task[],
  days: StudentPlanDay[],
  subjects: Subject[]
) {
  const activeTasks = tasks.filter((t) => !t.deleted_at && t.status !== "archived");
  const totalTasks = activeTasks.length;
  const completedTasks = activeTasks.filter((t) => t.status === "completed").length;
  const pendingTasks = activeTasks.filter((t) => t.status === "pending" || t.status === "in_progress").length;
  const delayedTasks = activeTasks.filter((t) => t.was_rolled_over && t.status !== "completed").length;
  const overallPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const completedDays = days.filter((d) => {
    if (d.is_completed) return true;
    const dayTasks = activeTasks.filter((t) => t.day_number === d.day_number);
    return dayTasks.length > 0 && dayTasks.every((t) => t.status === "completed");
  }).length;

  const subjectProgress: SubjectProgress[] = subjects
    .map((subject) => {
      const subjectTasks = activeTasks.filter((t) => t.subject_id === subject.id);
      const total = subjectTasks.length;
      const completed = subjectTasks.filter((t) => t.status === "completed").length;
      return {
        subjectId: subject.id,
        slug: subject.slug,
        nameAr: subject.name_ar,
        nameEn: subject.name_en,
        colorHex: subject.color_hex,
        total,
        completed,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    })
    .filter((sp) => sp.total > 0);

  return {
    totalTasks,
    completedTasks,
    pendingTasks,
    delayedTasks,
    overallPercentage,
    completedDays,
    totalDays: days.length,
    subjectProgress,
  };
}

export function isSupabaseConfigured(): boolean {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      key &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("YOUR_PROJECT_REF")
  );
}

export function formatRelativeTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return locale === "ar" ? "الآن" : "Just now";
  if (diffMins < 60) return locale === "ar" ? `منذ ${diffMins} دقيقة` : `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return locale === "ar" ? `منذ ${diffHours} ساعة` : `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return locale === "ar" ? `منذ ${diffDays} يوم` : `${diffDays}d ago`;
}
