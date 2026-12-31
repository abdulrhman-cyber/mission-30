"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, Users } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { onboardingSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";

export function OnboardingClient({
  defaultName,
  email,
}: {
  defaultName: string;
  email: string;
}) {
  const router = useRouter();
  const { locale, dict, toast } = useApp();
  const [role, setRole] = useState<"student" | "parent">("student");
  const [fullName, setFullName] = useState(defaultName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = onboardingSchema.safeParse({ role, fullName, locale });
    if (!parsed.success) {
      setError(locale === "ar" ? "يرجى إدخال اسم صحيح لا يقل عن حرفين." : "Please enter a valid name.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("complete_onboarding", {
        p_role: parsed.data.role,
        p_full_name: parsed.data.fullName,
        p_locale: parsed.data.locale,
      });

      if (rpcError) {
        if (rpcError.message.includes("complete_onboarding") && rpcError.message.includes("schema cache")) {
          setError(
            locale === "ar"
              ? "قاعدة البيانات غير مهيأة بعد: دالة complete_onboarding غير موجودة في Supabase. يرجى تشغيل ملف supabase/ALL_IN_ONE_SETUP.sql داخل Supabase SQL Editor ثم إعادة المحاولة."
              : "Database not initialized yet: public.complete_onboarding is missing in Supabase. Run supabase/ALL_IN_ONE_SETUP.sql in the Supabase SQL Editor, then try again."
          );
        } else {
          setError(rpcError.message);
        }
        setSubmitting(false);
        return;
      }

      toast(locale === "ar" ? "تم إعداد حسابك بنجاح!" : "Account setup complete!", "success");
      router.push(parsed.data.role === "parent" ? "/parent" : "/student");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete onboarding");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <Card className="w-full max-w-xl">
        <CardContent className="p-7 sm:p-8">
          <div className="mb-6 flex justify-center">
            <BrandLogo size="md" showSubtitle />
          </div>

          <h1 className="text-center text-2xl font-bold text-[var(--text-primary)]">
            {dict.auth.selectRole}
          </h1>
          <p className="mt-1.5 text-center text-sm text-[var(--text-muted)]">{email}</p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={cn(
                  "cursor-pointer rounded-2xl border p-4 text-start transition-all",
                  role === "student"
                    ? "border-[#14213D] bg-[#14213D]/5 ring-2 ring-[#FFC83D] dark:border-[#FFC83D] dark:bg-[#FFC83D]/10"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)]"
                )}
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#14213D] text-[#FFC83D]">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <p className="text-base font-bold text-[var(--text-primary)]">{dict.auth.studentRole}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {dict.auth.studentRoleDesc}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole("parent")}
                className={cn(
                  "cursor-pointer rounded-2xl border p-4 text-start transition-all",
                  role === "parent"
                    ? "border-[#14213D] bg-[#14213D]/5 ring-2 ring-[#FFC83D] dark:border-[#FFC83D] dark:bg-[#FFC83D]/10"
                    : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-muted)]"
                )}
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#22A06B] text-white">
                  <Users className="h-5 w-5" />
                </div>
                <p className="text-base font-bold text-[var(--text-primary)]">{dict.auth.parentRole}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {dict.auth.parentRoleDesc}
                </p>
              </button>
            </div>

            <div>
              <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-[var(--text-primary)]">
                {dict.auth.fullName}
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#FFC83D]/50"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" loading={submitting}>
              {dict.auth.completeSetup}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
