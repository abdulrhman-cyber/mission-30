import Link from "next/link";
import { AlertTriangle, BookOpen, ShieldCheck, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ActivityLog } from "@/types/database";

export default async function AdminOverviewPage() {
  await requireRole(["super_admin"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [
    studentsRes,
    activeStudentsRes,
    parentsRes,
    publishedPlansRes,
    allTasksRes,
    completedTasksRes,
    needsReviewRes,
    logsRes,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student").eq("status", "active"),
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "parent"),
    supabase.from("study_plans").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("tasks").select("id", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("status", "completed").is("deleted_at", null),
    supabase.from("task_templates").select("id", { count: "exact", head: true }).eq("needs_admin_verification", true),
    supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(12),
  ]);

  const totalTasks = allTasksRes.count ?? 0;
  const completedTasks = completedTasksRes.count ?? 0;
  const avgCompletion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const needsReviewCount = needsReviewRes.count ?? 0;
  const logs = (logsRes.data as ActivityLog[] | null) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">لوحة الإدارة العليا — Super Admin</h1>
        <p className="text-xs text-[var(--text-muted)]">
          إحصائيات حقيقية من قاعدة البيانات وإدارة الخطط الأصلية والحسابات.
        </p>
      </div>

      {needsReviewCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              يوجد <strong>{needsReviewCount}</strong> مهام في الخطة الأصلية (Missions 27, 29, 32) تحتاج مراجعة الإدارة لتأكيد المادة.
            </span>
          </div>
          <Link href="/admin/plans" className="text-xs font-bold underline">
            مراجعة الآن
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card>
          <CardContent className="p-5">
            <Users className="mb-2 h-4 w-4 text-[#14213D] dark:text-[#FFC83D]" />
            <p className="text-xs text-[var(--text-muted)]">إجمالي الطلاب</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{studentsRes.count ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <Users className="mb-2 h-4 w-4 text-[#22A06B]" />
            <p className="text-xs text-[var(--text-muted)]">الطلاب النشطون</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[#22A06B]">
              {activeStudentsRes.count ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <ShieldCheck className="mb-2 h-4 w-4 text-[#2563EB]" />
            <p className="text-xs text-[var(--text-muted)]">أولياء الأمور</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{parentsRes.count ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <BookOpen className="mb-2 h-4 w-4 text-[#7C3AED]" />
            <p className="text-xs text-[var(--text-muted)]">الخطط المنشورة</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{publishedPlansRes.count ?? 0}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 lg:col-span-1">
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">متوسط الإنجاز</p>
            <p className="font-display mt-3 text-2xl font-extrabold text-[#D99B00] dark:text-[#FFC83D]">
              {avgCompletion}%
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">أحدث الأنشطة على المنصة</h2>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--border-subtle)]">
          {logs.length === 0 ? (
            <p className="py-4 text-xs text-[var(--text-muted)]">لا توجد أنشطة مسجلة بعد.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <span className="font-medium text-[var(--text-primary)]">{log.summary}</span>
                <span className="shrink-0 text-[var(--text-muted)]">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
