"use client";

import { useState } from "react";
import { Archive, CheckCircle2, Copy, Plus, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import type { PlanStatus, StudyPlan } from "@/types/database";

export function AdminPlansClient({
  initialPlans,
  flaggedCountByPlan,
}: {
  initialPlans: StudyPlan[];
  flaggedCountByPlan: Record<string, number>;
}) {
  const { locale, dict, toast } = useApp();
  const [plans, setPlans] = useState<StudyPlan[]>(initialPlans);
  const [createOpen, setCreateOpen] = useState(false);
  const [titleAr, setTitleAr] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [totalDays, setTotalDays] = useState(30);
  const [saving, setSaving] = useState(false);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const supabase = createClient();
      const slug = `plan-${Date.now()}`;
      const { data, error } = await supabase
        .from("study_plans")
        .insert({
          slug,
          title_ar: titleAr.trim(),
          title_en: titleEn.trim(),
          total_days: totalDays,
          status: "draft",
          is_master: true,
        })
        .select("*")
        .single();
      if (error) throw error;
      setPlans((curr) => [data as StudyPlan, ...curr]);
      setCreateOpen(false);
      setTitleAr("");
      setTitleEn("");
      toast(dict.saved, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to create plan", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (plan: StudyPlan, nextStatus: PlanStatus) => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("study_plans")
        .update({
          status: nextStatus,
          published_at: nextStatus === "published" ? new Date().toISOString() : plan.published_at,
          archived_at: nextStatus === "archived" ? new Date().toISOString() : null,
        })
        .eq("id", plan.id)
        .select("*")
        .single();
      if (error) throw error;
      setPlans((curr) => curr.map((p) => (p.id === plan.id ? (data as StudyPlan) : p)));
      toast(dict.saved, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    }
  };

  const handleDuplicate = async (plan: StudyPlan) => {
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("study_plans")
        .insert({
          slug: `${plan.slug}-copy-${Date.now()}`,
          title_ar: `${plan.title_ar} (نسخة)`,
          title_en: `${plan.title_en} (Copy)`,
          description_ar: plan.description_ar,
          description_en: plan.description_en,
          total_days: plan.total_days,
          status: "draft",
          is_master: true,
          source_plan_id: plan.id,
        })
        .select("*")
        .single();
      if (error) throw error;
      setPlans((curr) => [data as StudyPlan, ...curr]);
      toast(locale === "ar" ? "تم نسخ الخطة كمسودة." : "Plan duplicated as draft.", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.plans}</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {locale === "ar"
              ? "إدارة الخطط الأصلية. تعديل الخطة الأصلية لا يؤثر على نسخ الطلاب المستقلة."
              : "Manage master plans. Edits never alter existing independent student copies."}
          </p>
        </div>
        <Button variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          {locale === "ar" ? "خطة جديدة" : "New Plan"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => {
          const flagged = flaggedCountByPlan[plan.id] ?? 0;
          return (
            <Card key={plan.id}>
              <CardHeader>
                <div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      plan.status === "published"
                        ? "bg-[#22A06B]/15 text-[#22A06B]"
                        : plan.status === "archived"
                          ? "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                    }`}
                  >
                    {plan.status}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)]">
                    {locale === "ar" ? plan.title_ar : plan.title_en}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {plan.total_days} {dict.student.days} · v{plan.current_version_number}
                  </p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {flagged > 0 && (
                  <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{flagged} {dict.admin.needsVerification}</span>
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {plan.status !== "published" && (
                    <Button variant="gold" size="sm" onClick={() => handleStatusChange(plan, "published")}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {dict.admin.publish}
                    </Button>
                  )}
                  <Button variant="secondary" size="sm" onClick={() => handleDuplicate(plan)}>
                    <Copy className="h-3.5 w-3.5" />
                    {dict.admin.duplicate}
                  </Button>
                  {plan.status !== "archived" && (
                    <Button variant="secondary" size="sm" onClick={() => handleStatusChange(plan, "archived")}>
                      <Archive className="h-3.5 w-3.5" />
                      {dict.admin.archive}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title={locale === "ar" ? "إنشاء خطة جديدة" : "Create Study Plan"}>
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <input
            type="text"
            required
            placeholder="عنوان الخطة (عربي)"
            value={titleAr}
            onChange={(e) => setTitleAr(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Plan title (English)"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
          />
          <input
            type="number"
            min={1}
            max={365}
            value={totalDays}
            onChange={(e) => setTotalDays(Number(e.target.value))}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              {dict.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {dict.create}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
