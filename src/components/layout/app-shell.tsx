"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Download,
  Globe,
  LayoutDashboard,
  CalendarRange,
  FileText,
  BarChart3,
  Settings,
  Users,
  BookOpen,
  ShieldCheck,
  Activity,
  HeartHandshake,
  LogOut,
  Moon,
  Sun,
  WifiOff,
  FileSpreadsheet,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Profile, UserRole } from "@/types/database";

interface NavItem {
  href: string;
  labelKey: keyof ReturnType<typeof useApp>["dict"]["nav"];
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  student: [
    { href: "/student", labelKey: "overview", icon: LayoutDashboard },
    { href: "/student/planner", labelKey: "planner", icon: CalendarRange },
    { href: "/student/notes", labelKey: "notes", icon: FileText },
    { href: "/student/analytics", labelKey: "analytics", icon: BarChart3 },
    { href: "/student/notifications", labelKey: "notifications", icon: Bell },
    { href: "/student/settings", labelKey: "settings", icon: Settings },
  ],
  parent: [
    { href: "/parent", labelKey: "overview", icon: LayoutDashboard },
    { href: "/parent/reports", labelKey: "reports", icon: FileSpreadsheet },
    { href: "/parent/encouragement", labelKey: "encouragement", icon: HeartHandshake },
    { href: "/parent/settings", labelKey: "settings", icon: Settings },
  ],
  super_admin: [
    { href: "/admin", labelKey: "overview", icon: LayoutDashboard },
    { href: "/admin/plans", labelKey: "plans", icon: BookOpen },
    { href: "/admin/students", labelKey: "students", icon: Users },
    { href: "/admin/parents", labelKey: "parents", icon: ShieldCheck },
    { href: "/admin/subjects", labelKey: "subjects", icon: CalendarRange },
    { href: "/admin/logs", labelKey: "logs", icon: Activity },
    { href: "/admin/settings", labelKey: "settings", icon: Settings },
  ],
};

export function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, setLocale, theme, setTheme, dict, canInstallPwa, installPwa, isOnline } = useApp();
  const navItems = NAV_BY_ROLE[profile.role];

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore if client not configured
    }
    router.push("/login");
    router.refresh();
  };

  const toggleLocale = () => setLocale(locale === "ar" ? "en" : "ar");
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href={navItems[0]?.href ?? "/"}>
            <BrandLogo size="sm" />
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === navItems[0]?.href
                ? pathname === item.href
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-[#14213D] text-white shadow-sm dark:bg-[#FFC83D] dark:text-[#14213D]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{dict.nav[item.labelKey]}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14213D]/10 text-sm font-bold text-[#14213D] dark:bg-[#FFC83D]/15 dark:text-[#FFC83D]">
              {profile.full_name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                {profile.full_name}
              </p>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {profile.role === "super_admin"
                  ? "Super Admin"
                  : profile.role === "parent"
                    ? dict.auth.parentRole
                    : dict.auth.studentRole}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{dict.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:ps-64">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <Link href={navItems[0]?.href ?? "/"}>
              <BrandLogo size="sm" />
            </Link>
          </div>

          <div className="hidden items-center gap-2 text-xs font-medium text-[var(--text-muted)] lg:flex">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <WifiOff className="h-3.5 w-3.5" />
                {locale === "ar" ? "غير متصل — لن يتم تأكيد الحفظ حتى عودة الاتصال" : "Offline — changes will not be saved until reconnected"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {canInstallPwa && (
              <button
                type="button"
                onClick={installPwa}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFC83D]/20 px-3 py-1.5 text-xs font-semibold text-[#14213D] transition hover:bg-[#FFC83D]/35 dark:text-[#FFC83D]"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{locale === "ar" ? "تثبيت التطبيق" : "Install App"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleLocale}
              aria-label="Toggle language"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-muted)]"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{locale === "ar" ? "EN" : "عربي"}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-muted)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 py-2 backdrop-blur-md lg:hidden">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === navItems[0]?.href
              ? pathname === item.href
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition",
                active ? "text-[#14213D] dark:text-[#FFC83D]" : "text-[var(--text-muted)]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{dict.nav[item.labelKey]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
