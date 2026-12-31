import type { UserRole } from "@/types/database";

export const BRAND_COLORS = {
  navy: "#14213D",
  gold: "#FFC83D",
  ivory: "#F8F5EC",
  white: "#FFFFFF",
  success: "#22A06B",
  muted: "#8A8F98",
} as const;

export const SUBJECT_COLORS: Record<string, { fg: string; bg: string; labelAr: string; labelEn: string }> = {
  arabic: {
    fg: "#22A06B",
    bg: "#E8F7F0",
    labelAr: "اللغة العربية",
    labelEn: "Arabic",
  },
  english: {
    fg: "#2563EB",
    bg: "#EAF1FE",
    labelAr: "اللغة الإنجليزية",
    labelEn: "English",
  },
  history: {
    fg: "#EA580C",
    bg: "#FFF0E6",
    labelAr: "التاريخ",
    labelEn: "History",
  },
  specialization: {
    fg: "#7C3AED",
    bg: "#F2ECFE",
    labelAr: "البرمجة والذكاء الاصطناعي",
    labelEn: "Programming & AI",
  },
  review: {
    fg: "#B45309",
    bg: "#FFF8E1",
    labelAr: "مهمة كبيرة / مراجعة",
    labelEn: "Major Review",
  },
};

export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  super_admin: "/admin",
  student: "/student",
  parent: "/parent",
};

export const PRIORITY_LABELS = {
  low: { ar: "منخفضة", en: "Low", className: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
  medium: { ar: "متوسطة", en: "Medium", className: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" },
  high: { ar: "عالية", en: "High", className: "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
  critical: { ar: "حرجة", en: "Critical", className: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" },
} as const;
