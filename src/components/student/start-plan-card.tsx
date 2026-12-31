"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import type { StudyPlan } from "@/types/database";

export function StartPlanCard({ plans }: { plans: StudyPlan[] }) {
  const router = useRouter();
  const { locale, dict, toast } = useApp();
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0]?.id ?? "");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (!selectedPlanId) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("clone_master_plan_for_student", {
        p_plan_id: selectedPlanId,
        p_start_date: startDate,
      });
      if (error) {
        toast(error.message, "error");
        setLoading(false);
        return;
      }
      toast(
        locale === "ar" ? "تم إنشاء نسختك المستقلة من الخطة بنجاح!" : "Your independent study plan is ready!",
        "success"
      );
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to start plan", "error");
      setLoading(false);
    }
  };

  return (
    <Card className="mx-auto max-w-2xl">
      <CardContent className="p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#14213D] text-[#FFC83D]">
          <Rocket className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.student.noPlanTitle}</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
          {dict.student.noPlanSub}
        </p>

        {plans.length === 0 ? (
          <div className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
            {locale === "ar"
              ? "لا توجد خطط منشورة حالياً. اطلب من الإدارة نشر الخطة الأصلية (راجع ملف supabase/seed.sql)."
              : "No published master plans found yet. Ask the administrator to publish a plan or run supabase/seed.sql."}
          </div>
        ) : (
          <div className="mt-6 space-y-4 text-start">
            <div className="space-y-2.5">
              {plans.map((plan) => (
                <label
                  key={plan.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    selectedPlanId === plan.id
                      ? "border-[#14213D] bg-[#14213D]/5 ring-2 ring-[#FFC83D]/60 dark:border-[#FFC83D]"
                      : "border-[var(--border-subtle)] hover:bg-[var(--bg-surface-muted)]"
                  }`}
                >
                  <input
                    type="radio"
                    name="planId"
                    value={plan.id}
                    checked={selectedPlanId === plan.id}
                    onChange={() => setSelectedPlanId(plan.id)}
                    className="mt-1 accent-[#14213D]"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)]">
                        {locale === "ar" ? plan.title_ar : plan.title_en}
                      </span>
                      <span className="rounded-full bg-[#FFC83D]/20 px-2.5 py-0.5 text-xs font-bold text-[#14213D] dark:text-[#FFC83D]">
                        {plan.total_days} {dict.student.days}
                      </span>
                    </div>
                    {(plan.description_ar || plan.description_en) && (
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {locale === "ar" ? plan.description_ar : plan.description_en}
                      </p>
                    )}
                  </div>
                </label>
              ))}
            </div>

            <div className="max-w-xs">
              <label htmlFor="startDate" className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                <Calendar className="h-4 w-4 text-[#D99B00]" />
                {dict.student.startDate}
              </label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#FFC83D]/50"
              />
            </div>

            <div className="pt-2">
              <Button variant="gold" size="lg" className="w-full sm:w-auto" loading={loading} onClick={handleStart}>
                <Rocket className="h-4 w-4" />
                {dict.student.startPlan}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
