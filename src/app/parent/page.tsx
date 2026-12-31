import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ParentDashboardClient } from "@/components/parent/parent-dashboard-client";
import type {
  ActivityLog,
  ParentStudentLink,
  StudentPlanAssignment,
  StudentPlanDay,
  Subject,
  Task,
} from "@/types/database";

export default async function ParentDashboardPage() {
  const profile = await requireRole(["parent"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: linkData } = await supabase
    .from("parent_student_links")
    .select("*, student_profile:profiles!parent_student_links_student_id_fkey(id, full_name, email, avatar_url)")
    .eq("parent_id", profile.id)
    .order("created_at", { ascending: false });

  const links = (linkData as ParentStudentLink[] | null) ?? [];
  const activeLink = links.find((l) => l.status === "active");

  if (!activeLink) {
    return (
      <ParentDashboardClient
        parentId={profile.id}
        links={links}
        assignment={null}
        days={[]}
        tasks={[]}
        subjects={[]}
        activities={[]}
      />
    );
  }

  const { data: assignmentData } = await supabase
    .from("student_plan_assignments")
    .select("*")
    .eq("student_id", activeLink.student_id)
    .eq("is_active", true)
    .maybeSingle();

  const assignment = (assignmentData as StudentPlanAssignment | null) ?? null;

  const [subjectsRes, activitiesRes, daysRes, tasksRes] = await Promise.all([
    supabase.from("subjects").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("subject_student_id", activeLink.student_id)
      .order("created_at", { ascending: false })
      .limit(15),
    assignment
      ? supabase
          .from("student_plan_days")
          .select("*")
          .eq("assignment_id", assignment.id)
          .order("day_number", { ascending: true })
      : Promise.resolve({ data: [] }),
    assignment
      ? supabase
          .from("tasks")
          .select("*")
          .eq("assignment_id", assignment.id)
          .is("deleted_at", null)
          .order("day_number", { ascending: true })
          .order("position", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  return (
    <ParentDashboardClient
      parentId={profile.id}
      links={links}
      assignment={assignment}
      days={(daysRes.data as StudentPlanDay[] | null) ?? []}
      tasks={(tasksRes.data as Task[] | null) ?? []}
      subjects={(subjectsRes.data as Subject[] | null) ?? []}
      activities={(activitiesRes.data as ActivityLog[] | null) ?? []}
    />
  );
}
