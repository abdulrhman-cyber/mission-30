import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StartPlanCard } from "@/components/student/start-plan-card";
import { StudentDashboardClient } from "@/components/student/student-dashboard-client";
import type {
  EncouragementMessage,
  RolloverOperation,
  StudentPlanAssignment,
  StudentPlanDay,
  StudentRecord,
  StudyPlan,
  Subject,
  Task,
} from "@/types/database";

export default async function StudentDashboardPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: assignmentData } = await supabase
    .from("student_plan_assignments")
    .select("*")
    .eq("student_id", profile.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!assignmentData) {
    const { data: publishedPlans } = await supabase
      .from("study_plans")
      .select("*")
      .eq("status", "published")
      .order("created_at", { ascending: true });

    return <StartPlanCard plans={(publishedPlans as StudyPlan[] | null) ?? []} />;
  }

  const assignment = assignmentData as StudentPlanAssignment;

  const [studentRes, daysRes, tasksRes, subjectsRes, rolloverRes, encouragementsRes] = await Promise.all([
    supabase.from("students").select("*").eq("id", profile.id).maybeSingle(),
    supabase
      .from("student_plan_days")
      .select("*")
      .eq("assignment_id", assignment.id)
      .order("day_number", { ascending: true }),
    supabase
      .from("tasks")
      .select("*")
      .eq("assignment_id", assignment.id)
      .is("deleted_at", null)
      .order("day_number", { ascending: true })
      .order("position", { ascending: true }),
    supabase.from("subjects").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("rollover_operations")
      .select("*")
      .eq("assignment_id", assignment.id)
      .is("undone_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("encouragement_messages")
      .select("*")
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  return (
    <StudentDashboardClient
      profile={profile}
      student={(studentRes.data as StudentRecord | null) ?? null}
      assignment={assignment}
      days={(daysRes.data as StudentPlanDay[] | null) ?? []}
      initialTasks={(tasksRes.data as Task[] | null) ?? []}
      subjects={(subjectsRes.data as Subject[] | null) ?? []}
      latestRollover={(rolloverRes.data as RolloverOperation | null) ?? null}
      encouragements={(encouragementsRes.data as EncouragementMessage[] | null) ?? []}
    />
  );
}
