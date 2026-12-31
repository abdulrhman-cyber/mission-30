import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { computeProgressMetrics } from "@/lib/utils";
import type { StudentPlanDay, Subject, Task } from "@/types/database";

export default async function ParentReportsPage() {
  const profile = await requireRole(["parent"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: activeLink } = await supabase
    .from("parent_student_links")
    .select("student_id, student_profile:profiles!parent_student_links_student_id_fkey(full_name)")
    .eq("parent_id", profile.id)
    .eq("status", "active")
    .maybeSingle();

  if (!activeLink) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-[var(--text-muted)]">
          اربط حسابك بحساب طالب أولاً لعرض التقرير الأسبوعي.
        </CardContent>
      </Card>
    );
  }

  const { data: assignment } = await supabase
    .from("student_plan_assignments")
    .select("*")
    .eq("student_id", activeLink.student_id)
    .eq("is_active", true)
    .maybeSingle();

  const [daysRes, tasksRes, subjectsRes] = await Promise.all([
    assignment
      ? supabase.from("student_plan_days").select("*").eq("assignment_id", assignment.id)
      : Promise.resolve({ data: [] }),
    assignment
      ? supabase.from("tasks").select("*").eq("assignment_id", assignment.id).is("deleted_at", null)
      : Promise.resolve({ data: [] }),
    supabase.from("subjects").select("*").order("sort_order", { ascending: true }),
  ]);

  const metrics = computeProgressMetrics(
    (tasksRes.data as Task[] | null) ?? [],
    (daysRes.data as StudentPlanDay[] | null) ?? [],
    (subjectsRes.data as Subject[] | null) ?? []
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">التقرير الأسبوعي / Weekly Report</h1>
        <p className="text-xs text-[var(--text-muted)]">
          ملخص مباشر من بيانات المهام الفعلية للطالب.
        </p>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">ملخص الأداء العام</h2>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--bg-page)] p-4">
            <p className="text-xs text-[var(--text-muted)]">نسبة الإنجاز الكلية</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[#22A06B]">
              {metrics.overallPercentage}%
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-page)] p-4">
            <p className="text-xs text-[var(--text-muted)]">المهام المكتملة</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
              {metrics.completedTasks} / {metrics.totalTasks}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-page)] p-4">
            <p className="text-xs text-[var(--text-muted)]">الأيام المكتملة</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
              {metrics.completedDays} / {metrics.totalDays}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">تفصيل الإنجاز حسب المادة</h2>
        </CardHeader>
        <CardContent className="space-y-4">
          {metrics.subjectProgress.map((sp) => (
            <div key={sp.subjectId}>
              <div className="mb-1 flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text-primary)]">{sp.nameAr}</span>
                <span className="text-xs text-[var(--text-muted)]">
                  {sp.completed} / {sp.total} ({sp.percentage}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                <div className="h-full rounded-full" style={{ width: `${sp.percentage}%`, backgroundColor: sp.colorHex }} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
