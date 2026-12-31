"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { computeProgressMetrics } from "@/lib/utils";
import type { StudentPlanDay, Subject, Task } from "@/types/database";

export function AnalyticsClient({
  tasks,
  days,
  subjects,
}: {
  tasks: Task[];
  days: StudentPlanDay[];
  subjects: Subject[];
}) {
  const { locale, dict } = useApp();
  const metrics = useMemo(() => computeProgressMetrics(tasks, days, subjects), [tasks, days, subjects]);

  const dailyChartData = useMemo(() => {
    return days.slice(0, 14).map((d) => {
      const dayTasks = tasks.filter((t) => t.day_number === d.day_number && !t.deleted_at && t.status !== "archived");
      const completed = dayTasks.filter((t) => t.status === "completed").length;
      const pending = dayTasks.length - completed;
      return {
        name: `D${d.day_number}`,
        completed,
        pending,
      };
    });
  }, [days, tasks]);

  const subjectChartData = metrics.subjectProgress.map((sp) => ({
    name: locale === "ar" ? sp.nameAr : sp.nameEn,
    percentage: sp.percentage,
    completed: sp.completed,
    total: sp.total,
    color: sp.colorHex,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.analytics}</h1>
        <p className="text-xs text-[var(--text-muted)]">
          {locale === "ar"
            ? "إحصائيات دقيقة محسوبة مباشرة من سجلات المهام الفعلية."
            : "Accurate progress metrics computed directly from your database task records."}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">{dict.student.overallProgress}</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[var(--text-primary)]">
              {metrics.overallPercentage}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">{dict.student.completedTasks}</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[#22A06B]">
              {metrics.completedTasks}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">{dict.student.pendingTasks}</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[var(--text-primary)]">
              {metrics.pendingTasks}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">{dict.parent.delayedTasks}</p>
            <p className="font-display mt-1 text-3xl font-extrabold text-[#EA580C]">
              {metrics.delayedTasks}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {locale === "ar" ? "نسبة الإنجاز حسب المادة" : "Completion by Subject"}
            </h2>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip />
                <Bar dataKey="percentage" radius={[8, 8, 0, 0]}>
                  {subjectChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {locale === "ar" ? "التقدم اليومي (أول 14 يوماً)" : "Daily Progress (First 14 Days)"}
            </h2>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyChartData} margin={{ top: 10, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="completed" stackId="a" fill="#22A06B" radius={[0, 0, 0, 0]} />
                <Bar dataKey="pending" stackId="a" fill="#FFC83D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Subject Breakdown */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {locale === "ar" ? "تفاصيل المواد" : "Subject Breakdown"}
          </h2>
        </CardHeader>
        <CardContent className="space-y-4">
          {metrics.subjectProgress.map((sp) => (
            <div key={sp.subjectId}>
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="font-semibold text-[var(--text-primary)]">
                  {locale === "ar" ? sp.nameAr : sp.nameEn}
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {sp.completed} / {sp.total} ({sp.percentage}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${sp.percentage}%`, backgroundColor: sp.colorHex }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
