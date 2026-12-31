"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Flame,
  Heart,
  Play,
  RotateCcw,
  Star,
  Clock,
  Dumbbell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SubjectBadge, StatusPill } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/modal";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import {
  cn,
  computeProgressMetrics,
  formatDayNumber,
  formatRelativeDate,
  formatRelativeTime,
} from "@/lib/utils";
import type {
  EncouragementMessage,
  Profile,
  RolloverOperation,
  StudentPlanAssignment,
  StudentPlanDay,
  StudentRecord,
  Subject,
  Task,
} from "@/types/database";

export function StudentDashboardClient({
  profile,
  student,
  assignment,
  days,
  initialTasks,
  subjects,
  latestRollover,
  encouragements,
}: {
  profile: Profile;
  student: StudentRecord | null;
  assignment: StudentPlanAssignment;
  days: StudentPlanDay[];
  initialTasks: Task[];
  subjects: Subject[];
  latestRollover: RolloverOperation | null;
  encouragements: EncouragementMessage[];
}) {
  const router = useRouter();
  const { locale, dict, toast, isOnline } = useApp();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [rolloverOpen, setRolloverOpen] = useState(false);
  const [rolloverLoading, setRolloverLoading] = useState(false);
  const [undoLoading, setUndoLoading] = useState(false);
  const missionSectionRef = useRef<HTMLDivElement>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const metrics = useMemo(() => computeProgressMetrics(tasks, days, subjects), [tasks, days, subjects]);

  const currentDay = assignment.current_day_number;
  const todayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.day_number === currentDay && !t.deleted_at && t.status !== "archived")
        .sort((a, b) => a.position - b.position),
    [tasks, currentDay]
  );

  const upcomingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.day_number > currentDay && t.status !== "completed" && !t.deleted_at)
        .sort((a, b) => a.day_number - b.day_number || a.position - b.position)
        .slice(0, 6),
    [tasks, currentDay]
  );

  const todayCompleted = todayTasks.filter((t) => t.status === "completed").length;
  const todayPct = todayTasks.length > 0 ? Math.round((todayCompleted / todayTasks.length) * 100) : 0;

  const handleToggleTask = async (task: Task) => {
    if (!isOnline) {
      toast(
        locale === "ar"
          ? "لا يوجد اتصال بالإنترنت — لم يتم حفظ التغيير."
          : "You are offline — task update was not saved.",
        "error"
      );
      return;
    }

    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const completedAt = nextStatus === "completed" ? new Date().toISOString() : null;
    const previousTasks = tasks;

    // Optimistic update with explicit rollback on failure
    setTogglingId(task.id);
    setTasks((prev) =>
      prev.map((item) =>
        item.id === task.id ? { ...item, status: nextStatus, completed_at: completedAt } : item
      )
    );

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("tasks")
        .update({ status: nextStatus, completed_at: completedAt })
        .eq("id", task.id);

      if (error) throw error;

      if (nextStatus === "completed") {
        await supabase.from("task_completions").insert({
          task_id: task.id,
          student_id: profile.id,
          subject_id: task.subject_id,
          day_number: task.day_number,
          duration_minutes: task.estimated_minutes,
        });
      }

      await supabase.from("task_history").insert({
        task_id: task.id,
        student_id: profile.id,
        assignment_id: assignment.id,
        actor_id: profile.id,
        action: nextStatus === "completed" ? "completed" : "reopened",
        from_day: task.day_number,
        to_day: task.day_number,
      });

      await supabase.from("activity_logs").insert({
        actor_id: profile.id,
        subject_student_id: profile.id,
        entity_type: "task",
        entity_id: task.id,
        action: nextStatus === "completed" ? "task_completed" : "task_reopened",
        summary: `${nextStatus === "completed" ? "Completed" : "Reopened"}: ${task.title}`,
      });
    } catch (err) {
      // Roll back optimistic state
      setTasks(previousTasks);
      toast(
        err instanceof Error
          ? err.message
          : locale === "ar"
            ? "فشل تحديث المهمة"
            : "Failed to update task",
        "error"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleRollover = async () => {
    setRolloverLoading(true);
    try {
      const supabase = createClient();
      const idempotencyKey = `rollover-${assignment.id}-day${currentDay}-${Date.now()}`;
      const { data, error } = await supabase.rpc("rollover_student_day", {
        p_assignment_id: assignment.id,
        p_idempotency_key: idempotencyKey,
      });

      if (error) throw error;

      const movedCount = (data as { moved_count?: number } | null)?.moved_count ?? 0;
      toast(
        locale === "ar"
          ? `تم الانتقال إلى اليوم ${currentDay + 1} (ترحيل ${movedCount} مهام غير مكتملة).`
          : `Advanced to Day ${currentDay + 1} (${movedCount} unfinished tasks rolled over).`,
        "success"
      );
      setRolloverOpen(false);
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Rollover failed", "error");
    } finally {
      setRolloverLoading(false);
    }
  };

  const handleUndoRollover = async () => {
    if (!latestRollover) return;
    setUndoLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("undo_rollover_operation", {
        p_operation_id: latestRollover.id,
      });
      if (error) throw error;
      toast(
        locale === "ar" ? "تم التراجع عن آخر عملية ترحيل." : "Last rollover undone successfully.",
        "success"
      );
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Undo failed", "error");
    } finally {
      setUndoLoading(false);
    }
  };

  const scrollToMission = () => {
    missionSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-[#14213D] p-6 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-[#FFC83D]/15 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-medium text-white/75">
              {dict.student.welcomeBack}{" "}
              <span className="font-bold text-white">{profile.full_name}</span>
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                DAY {formatDayNumber(currentDay)}{" "}
                <span className="text-xl font-medium text-white/50">/ {assignment.total_days}</span>
              </h1>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#FFC83D]">
                {formatRelativeDate(assignment.start_date, currentDay, locale)}
              </span>
            </div>

            {/* Progress bar */}
            <div className="mt-5 max-w-md">
              <div className="mb-1.5 flex items-center justify-between text-xs text-white/75">
                <span>{dict.student.overallProgress}</span>
                <span className="font-bold text-[#FFC83D]">{metrics.overallPercentage}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#FFC83D] transition-all duration-300"
                  style={{ width: `${metrics.overallPercentage}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="gold" size="lg" onClick={scrollToMission}>
              <Play className="h-4 w-4 fill-current" />
              {dict.student.startMission}
            </Button>
            <Button
              variant="secondary"
              size="lg"
              className="border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => setRolloverOpen(true)}
            >
              <CalendarClock className="h-4 w-4" />
              {dict.student.startNextDay}
            </Button>
          </div>
        </div>
      </div>

      {/* Undo Rollover Banner */}
      {latestRollover && !latestRollover.undone_at && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFC83D]/50 bg-[#FFC83D]/15 px-4 py-3 text-sm text-[#14213D] dark:text-[#FFC83D]">
          <span>
            {locale === "ar"
              ? `آخر عملية ترحيل: من اليوم ${latestRollover.from_day_number} إلى ${latestRollover.to_day_number} (${latestRollover.moved_task_count} مهام مرحّلة).`
              : `Last rollover: Day ${latestRollover.from_day_number} → Day ${latestRollover.to_day_number} (${latestRollover.moved_task_count} tasks moved).`}
          </span>
          <Button variant="secondary" size="sm" loading={undoLoading} onClick={handleUndoRollover}>
            <RotateCcw className="h-3.5 w-3.5" />
            {dict.student.undoRollover}
          </Button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">{dict.student.completedTasks}</p>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-[#22A06B]">
              {metrics.completedTasks}
              <span className="text-sm font-medium text-[var(--text-muted)]"> / {metrics.totalTasks}</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">{dict.student.pendingTasks}</p>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
              {metrics.pendingTasks}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">{dict.student.completedDays}</p>
            <p className="font-display mt-1.5 text-2xl font-extrabold text-[var(--text-primary)]">
              {metrics.completedDays}
              <span className="text-sm font-medium text-[var(--text-muted)]"> / {metrics.totalDays}</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--text-muted)]">{dict.student.streak}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
              <Flame className="h-5 w-5 text-[#EA580C]" />
              <p className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                {student?.streak_days ?? 0}{" "}
                <span className="text-xs font-medium text-[var(--text-muted)]">{dict.student.days}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Daily Mission Tasks */}
        <div ref={missionSectionRef} className="space-y-4 lg:col-span-8">
          <Card>
            <CardHeader>
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {dict.student.dailyMission} — Mission {currentDay}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {todayCompleted} / {todayTasks.length} ({todayPct}%)
                </p>
              </div>
              <Link href="/student/planner">
                <Button variant="secondary" size="sm">
                  {dict.nav.planner}
                  {locale === "ar" ? <ArrowLeft className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {todayTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-10 text-center text-sm text-[var(--text-muted)]">
                  {locale === "ar"
                    ? "لا توجد مهام متبقية في هذا اليوم. يمكنك إضافة مهمة أو البدء باليوم التالي."
                    : "No tasks on this day. Add a task or start the next day."}
                </div>
              ) : (
                todayTasks.map((task) => {
                  const done = task.status === "completed";
                  const subject = task.subject_id ? subjectMap.get(task.subject_id) : null;
                  return (
                    <div
                      key={task.id}
                      className={cn(
                        "group flex items-start gap-3.5 rounded-2xl border p-4 transition-all",
                        done
                          ? "border-[#22A06B]/30 bg-[#22A06B]/5"
                          : "border-[var(--border-subtle)] bg-[var(--bg-page)]/60 hover:border-[#14213D]/30"
                      )}
                    >
                      <button
                        type="button"
                        disabled={togglingId === task.id}
                        onClick={() => handleToggleTask(task)}
                        aria-label={done ? "Mark task pending" : "Mark task complete"}
                        className="mt-0.5 shrink-0 cursor-pointer transition-transform active:scale-90 disabled:opacity-50"
                      >
                        {done ? (
                          <CheckCircle2 className="h-6 w-6 text-[#22A06B]" />
                        ) : (
                          <Circle className="h-6 w-6 text-[var(--text-muted)] group-hover:text-[#14213D] dark:group-hover:text-[#FFC83D]" />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SubjectBadge subject={subject} locale={locale} />
                          {task.kind === "major_mission" && (
                            <StatusPill className="bg-[#FFC83D]/25 text-[#92400E] dark:text-[#FFC83D]">
                              <Star className="h-3 w-3" />
                              {dict.student.majorBadge}
                            </StatusPill>
                          )}
                          {task.kind === "rest_day" && (
                            <StatusPill className="bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              <Dumbbell className="h-3 w-3" />
                              {dict.student.restDayBadge}
                            </StatusPill>
                          )}
                          {task.was_rolled_over && (
                            <StatusPill className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              {dict.student.rolledOverBadge}
                            </StatusPill>
                          )}
                          {task.is_personal && (
                            <StatusPill className="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                              {dict.student.personalBadge}
                            </StatusPill>
                          )}
                        </div>
                        <p
                          className={cn(
                            "mt-1.5 text-sm font-semibold leading-relaxed",
                            done ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"
                          )}
                        >
                          {task.title}
                        </p>
                        {task.estimated_minutes > 0 && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <Clock className="h-3 w-3" />
                            {task.estimated_minutes} {locale === "ar" ? "دقيقة" : "min"}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        {/* Side Column: Upcoming & Parent Messages */}
        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {dict.student.upcomingTasks}
              </h2>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingTasks.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  {locale === "ar" ? "لا توجد مهام قادمة." : "No upcoming tasks."}
                </p>
              ) : (
                upcomingTasks.map((task) => {
                  const subject = task.subject_id ? subjectMap.get(task.subject_id) : null;
                  return (
                    <div
                      key={task.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]/50 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[var(--text-muted)]">
                          Day {formatDayNumber(task.day_number)}
                        </span>
                        <SubjectBadge subject={subject} locale={locale} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">
                        {task.title}
                      </p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Heart className="h-4 w-4 text-rose-500" />
                {dict.student.messagesFromParents}
              </h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {encouragements.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  {locale === "ar"
                    ? "لا توجد رسائل تشجيعية بعد. يمكنك ربط حساب ولي الأمر من الإعدادات."
                    : "No encouragement messages yet. Connect a parent account in Settings."}
                </p>
              ) : (
                encouragements.slice(0, 4).map((msg) => (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-rose-200/60 bg-rose-50/50 p-3 dark:border-rose-900/50 dark:bg-rose-950/20"
                  >
                    <p className="text-xs leading-relaxed text-[var(--text-primary)]">{msg.message}</p>
                    <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
                      {formatRelativeTime(msg.created_at, locale)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={rolloverOpen}
        onClose={() => setRolloverOpen(false)}
        onConfirm={handleRollover}
        title={dict.student.confirmRolloverTitle}
        body={dict.student.confirmRolloverBody}
        confirmLabel={dict.student.startNextDay}
        cancelLabel={dict.cancel}
        variant="gold"
        loading={rolloverLoading}
      />
    </div>
  );
}
