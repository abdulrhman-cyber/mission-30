import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AnalyticsClient } from "@/components/student/analytics-client";
import type { StudentPlanDay, Subject, Task } from "@/types/database";

export default async function StudentAnalyticsPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: assignment } = await supabase
    .from("student_plan_assignments")
    .select("id")
    .eq("student_id", profile.id)
    .eq("is_active", true)
    .maybeSingle();

  if (!assignment) {
    return (
      <AnalyticsClient tasks={[]} days={[]} subjects={[]} />
    );
  }

  const [daysRes, tasksRes, subjectsRes] = await Promise.all([
    supabase
      .from("student_plan_days")
      .select("*")
      .eq("assignment_id", assignment.id)
      .order("day_number", { ascending: true }),
    supabase
      .from("tasks")
      .select("*")
      .eq("assignment_id", assignment.id)
      .is("deleted_at", null),
    supabase.from("subjects").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <AnalyticsClient
      tasks={(tasksRes.data as Task[] | null) ?? []}
      days={(daysRes.data as StudentPlanDay[] | null) ?? []}
      subjects={(subjectsRes.data as Subject[] | null) ?? []}
    />
  );
}
