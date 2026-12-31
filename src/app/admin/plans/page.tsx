import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminPlansClient } from "@/components/admin/admin-plans-client";
import type { StudyPlan } from "@/types/database";

export default async function AdminPlansPage() {
  await requireRole(["super_admin"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [plansRes, flaggedRes] = await Promise.all([
    supabase.from("study_plans").select("*").order("created_at", { ascending: false }),
    supabase.from("task_templates").select("plan_id").eq("needs_admin_verification", true),
  ]);

  const flaggedCountByPlan: Record<string, number> = {};
  for (const row of flaggedRes.data ?? []) {
    const pid = String(row.plan_id);
    flaggedCountByPlan[pid] = (flaggedCountByPlan[pid] ?? 0) + 1;
  }

  return (
    <AdminPlansClient
      initialPlans={(plansRes.data as StudyPlan[] | null) ?? []}
      flaggedCountByPlan={flaggedCountByPlan}
    />
  );
}
