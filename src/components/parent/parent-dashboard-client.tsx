"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  HeartHandshake,
  KeyRound,
  Send,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SubjectBadge } from "@/components/ui/badge";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { computeProgressMetrics, formatDayNumber, formatRelativeTime } from "@/lib/utils";
import type {
  ActivityLog,
  ParentStudentLink,
  StudentPlanAssignment,
  StudentPlanDay,
  Subject,
  Task,
} from "@/types/database";

export function ParentDashboardClient({
  parentId,
  links,
  assignment,
  days,
  tasks,
  subjects,
  activities,
}: {
  parentId: string;
  links: ParentStudentLink[];
  assignment: StudentPlanAssignment | null;
  days: StudentPlanDay[];
  tasks: Task[];
  subjects: Subject[];
  activities: ActivityLog[];
}) {
  const router = useRouter();
  const { locale, dict, toast } = useApp();
  const [inviteCode, setInviteCode] = useState("");
  const [redeeming, setRedeeming] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const activeLink = links.find((l) => l.status === "active") ?? null;
  const pendingLink = links.find((l) => l.status === "pending") ?? null;
  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const metrics = useMemo(() => computeProgressMetrics(tasks, days, subjects), [tasks, days, subjects]);

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setRedeeming(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("redeem_parent_invitation", {
        p_code: inviteCode.trim(),
      });
      if (error) throw error;
      toast(
        locale === "ar"
          ? "تم إرسال طلب الربط! بانتظار موافقة الطالب."
          : "Connection request sent! Waiting for student approval.",
        "success"
      );
      setInviteCode("");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Invalid code", "error");
    } finally {
      setRedeeming(false);
    }
  };

  const handleSendEncouragement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLink || !message.trim()) return;
    setSending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("encouragement_messages").insert({
        parent_id: parentId,
        student_id: activeLink.student_id,
        message: message.trim(),
      });
      if (error) throw error;
      toast(locale === "ar" ? "تم إرسال رسالة التشجيع للطالب!" : "Encouragement sent!", "success");
      setMessage("");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed to send", "error");
    } finally {
      setSending(false);
    }
  };

  if (!activeLink) {
    return (
      <div className="mx-auto max-w-xl space-y-6 py-8">
        <Card>
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#14213D] text-[#FFC83D]">
              <KeyRound className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.parent.connectTitle}</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{dict.parent.connectSub}</p>

            {pendingLink && (
              <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                {dict.parent.pendingApproval}
              </div>
            )}

            <form onSubmit={handleRedeemCode} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="AB12CD34"
                className="h-11 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 text-center font-mono text-base font-bold tracking-widest uppercase outline-none focus:ring-2 focus:ring-[#FFC83D]"
              />
              <Button type="submit" variant="primary" size="lg" loading={redeeming}>
                {dict.parent.sendRequest}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const todayTasks = assignment
    ? tasks.filter((t) => t.day_number === assignment.current_day_number && !t.deleted_at && t.status !== "archived")
    : [];
  const delayedTasks = tasks.filter((t) => t.was_rolled_over && t.status !== "completed" && !t.deleted_at);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.parent.title}</h1>
          <p className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#22A06B]" />
            <span>
              {activeLink.student_profile?.full_name ?? "Student"} · {dict.parent.readOnlyNote}
            </span>
          </p>
        </div>
        {assignment && (
          <span className="rounded-full bg-[#14213D] px-4 py-1.5 font-display text-sm font-bold text-[#FFC83D]">
            DAY {formatDayNumber(assignment.current_day_number)} / {assignment.total_days}
          </span>
        )}
      </div>

      {/* KPIs */}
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Subject Progress Chart */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {locale === "ar" ? "تقدم المواد" : "Subject Progress"}
            </h2>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.subjectProgress.map((sp) => ({
                  name: locale === "ar" ? sp.nameAr : sp.nameEn,
                  percentage: sp.percentage,
                  color: sp.colorHex,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="percentage" radius={[8, 8, 0, 0]}>
                  {metrics.subjectProgress.map((sp, i) => (
                    <Cell key={i} fill={sp.colorHex} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Encouragement Box */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <HeartHandshake className="h-4 w-4 text-rose-500" />
              {dict.parent.sendEncouragement}
            </h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendEncouragement} className="space-y-3">
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={dict.parent.encouragementPlaceholder}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
              />
              <Button type="submit" variant="gold" className="w-full" loading={sending}>
                <Send className="h-4 w-4" />
                {dict.parent.sendEncouragement}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Today's Tasks & Delayed Tasks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {locale === "ar" ? "مهام اليوم" : "Today's Tasks"}
            </h2>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {todayTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">{locale === "ar" ? "لا توجد مهام." : "No tasks."}</p>
            ) : (
              todayTasks.map((t) => (
                <div key={t.id} className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
                  {t.status === "completed" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22A06B]" />
                  ) : (
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <SubjectBadge subject={t.subject_id ? subjectMap.get(t.subject_id) : null} locale={locale} />
                    <p className="mt-1 text-xs font-semibold text-[var(--text-primary)]">{t.title}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <AlertTriangle className="h-4 w-4 text-[#EA580C]" />
              {dict.parent.delayedTasks}
            </h2>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {delayedTasks.length === 0 ? (
              <p className="text-xs text-[#22A06B]">
                {locale === "ar" ? "ممتاز! لا توجد مهام متأخرة حالياً." : "Great! No delayed tasks right now."}
              </p>
            ) : (
              delayedTasks.map((t) => (
                <div key={t.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <div className="flex items-center justify-between">
                    <SubjectBadge subject={t.subject_id ? subjectMap.get(t.subject_id) : null} locale={locale} />
                    <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
                      Day {t.day_number} · ×{t.rollover_count}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-[var(--text-primary)]">{t.title}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity History */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">{dict.admin.recentActivity}</h2>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--border-subtle)]">
          {activities.length === 0 ? (
            <p className="py-4 text-xs text-[var(--text-muted)]">
              {locale === "ar" ? "لا توجد أنشطة مسجلة بعد." : "No activity recorded yet."}
            </p>
          ) : (
            activities.map((act) => (
              <div key={act.id} className="flex items-center justify-between gap-3 py-3">
                <p className="text-xs font-medium text-[var(--text-primary)]">{act.summary}</p>
                <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                  {formatRelativeTime(act.created_at, locale)}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
