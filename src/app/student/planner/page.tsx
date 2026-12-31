import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PlanEditorClient } from "@/components/student/plan-editor-client";
import { EmptyState } from "@/components/ui/empty-state";
import { CalendarRange } from "lucide-react";
import type { StudentPlanAssignment, StudentPlanDay, Subject, Task } from "@/types/database";

export default async function StudentPlannerPage() {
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
    return (
      <EmptyState
        icon={CalendarRange}
        title="لا توجد خطة نشطة حالياً"
        description="ابدأ خطتك الدراسية من لوحة الطالب أولاً لتتمكن من استخدام محرر الخطة الديناميكي."
        action={
          <Link
            href="/student"
            className="inline-flex h-10 items-center rounded-xl bg-[#14213D] px-5 text-sm font-semibold text-white"
          >
            العودة للوحة الطالب
          </Link>
        }
      />
    );
  }

  const assignment = assignmentData as StudentPlanAssignment;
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
      .is("deleted_at", null)
      .order("day_number", { ascending: true })
      .order("position", { ascending: true }),
    supabase.from("subjects").select("*").order("sort_order", { ascending: true }),
  ]);

  return (
    <PlanEditorClient
      studentId={profile.id}
      assignment={assignment}
      days={(daysRes.data as StudentPlanDay[] | null) ?? []}
      initialTasks={(tasksRes.data as Task[] | null) ?? []}
      subjects={(subjectsRes.data as Subject[] | null) ?? []}
    />
  );
}
