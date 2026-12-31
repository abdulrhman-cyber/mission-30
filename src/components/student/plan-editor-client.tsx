"use client";

import React, { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowRightLeft,
  CheckCircle2,
  Circle,
  Copy,
  GripVertical,
  Merge,
  Pencil,
  Plus,
  Save,
  Scissors,
  Trash2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SubjectBadge } from "@/components/ui/badge";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { cn, formatDayNumber, formatRelativeDate } from "@/lib/utils";
import { PRIORITY_LABELS } from "@/lib/constants";
import type {
  StudentPlanAssignment,
  StudentPlanDay,
  Subject,
  Task,
  TaskPriority,
} from "@/types/database";

type SaveState = "idle" | "saving" | "saved" | "failed";

function SortableTaskCard({
  task,
  subject,
  locale,
  selected,
  onSelectToggle,
  onToggleComplete,
  onEdit,
  onMove,
  onSplit,
  onDuplicate,
  onDelete,
}: {
  task: Task;
  subject: Subject | undefined;
  locale: "ar" | "en";
  selected: boolean;
  onSelectToggle: (id: string) => void;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onMove: (task: Task) => void;
  onSplit: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { dayNumber: task.day_number },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const done = task.status === "completed";
  const priorityInfo = PRIORITY_LABELS[task.priority];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "rounded-xl border bg-[var(--bg-surface)] p-3 transition-shadow",
        isDragging ? "z-30 opacity-60 shadow-xl ring-2 ring-[#FFC83D]" : "hover:shadow-sm",
        selected ? "border-[#14213D] ring-1 ring-[#14213D] dark:border-[#FFC83D] dark:ring-[#FFC83D]" : "border-[var(--border-subtle)]"
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag task"
          className="mt-0.5 cursor-grab touch-none rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          aria-label={done ? "Mark pending" : "Mark completed"}
          className="mt-0.5 shrink-0 cursor-pointer"
        >
          {done ? (
            <CheckCircle2 className="h-4 w-4 text-[#22A06B]" />
          ) : (
            <Circle className="h-4 w-4 text-[var(--text-muted)]" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <SubjectBadge subject={subject} locale={locale} />
            <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-medium", priorityInfo.className)}>
              {priorityInfo[locale]}
            </span>
          </div>
          <p
            className={cn(
              "mt-1 text-xs font-semibold leading-snug",
              done ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"
            )}
          >
            {task.title}
          </p>
          {task.personal_notes && (
            <p className="mt-1 line-clamp-1 text-[10px] text-[var(--text-muted)]">{task.personal_notes}</p>
          )}
        </div>

        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelectToggle(task.id)}
          aria-label="Select task for merging"
          className="mt-1 h-3.5 w-3.5 cursor-pointer accent-[#14213D]"
        />
      </div>

      <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-[var(--border-subtle)]/70 pt-2">
        <button
          type="button"
          onClick={() => onMove(task)}
          title={locale === "ar" ? "نقل ليوم آخر" : "Move to day"}
          className="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowRightLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onSplit(task)}
          title={locale === "ar" ? "تقسيم المهمة" : "Split task"}
          className="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
        >
          <Scissors className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDuplicate(task)}
          title={locale === "ar" ? "تكرار" : "Duplicate"}
          className="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onEdit(task)}
          title={locale === "ar" ? "تعديل" : "Edit"}
          className="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task)}
          title={locale === "ar" ? "حذف" : "Delete"}
          className="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

function DayDropColumn({
  day,
  isCurrent,
  startDate,
  locale,
  tasks,
  subjectMap,
  selectedIds,
  onSelectToggle,
  onAddClick,
  onToggleComplete,
  onEdit,
  onMove,
  onSplit,
  onDuplicate,
  onDelete,
}: {
  day: StudentPlanDay;
  isCurrent: boolean;
  startDate: string;
  locale: "ar" | "en";
  tasks: Task[];
  subjectMap: Map<string, Subject>;
  selectedIds: Set<string>;
  onSelectToggle: (id: string) => void;
  onAddClick: (dayNumber: number) => void;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onMove: (task: Task) => void;
  onSplit: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `day-${day.day_number}`,
    data: { dayNumber: day.day_number },
  });

  const completed = tasks.filter((t) => t.status === "completed").length;

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex h-full min-h-[220px] flex-col rounded-2xl border p-3 transition-colors",
        isCurrent
          ? "border-[#FFC83D] bg-[#FFC83D]/5"
          : "border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/45",
        isOver && "border-[#14213D] bg-[#FFC83D]/15 ring-2 ring-[#FFC83D]"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-display text-sm font-extrabold text-[var(--text-primary)]">
              Day {formatDayNumber(day.day_number)}
            </span>
            {isCurrent && (
              <span className="rounded-full bg-[#14213D] px-2 py-0.5 text-[10px] font-bold text-[#FFC83D]">
                {locale === "ar" ? "اليوم" : "Today"}
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            {formatRelativeDate(startDate, day.day_number, locale)} · {completed}/{tasks.length}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAddClick(day.day_number)}
          aria-label={`Add task to day ${day.day_number}`}
          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[#FFC83D]/25"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-1 flex-col gap-2">
          {tasks.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] p-4 text-center text-[11px] text-[var(--text-muted)]">
              {locale === "ar" ? "اسحب مهمة إلى هنا" : "Drop a task here"}
            </div>
          ) : (
            tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                subject={task.subject_id ? subjectMap.get(task.subject_id) : undefined}
                locale={locale}
                selected={selectedIds.has(task.id)}
                onSelectToggle={onSelectToggle}
                onToggleComplete={onToggleComplete}
                onEdit={onEdit}
                onMove={onMove}
                onSplit={onSplit}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export function PlanEditorClient({
  studentId,
  assignment,
  days,
  initialTasks,
  subjects,
}: {
  studentId: string;
  assignment: StudentPlanAssignment;
  days: StudentPlanDay[];
  initialTasks: Task[];
  subjects: Subject[];
}) {
  const { locale, dict, toast, isOnline } = useApp();
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [activeDragTask, setActiveDragTask] = useState<Task | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterSubject, setFilterSubject] = useState<string>("all");

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formDay, setFormDay] = useState(assignment.current_day_number);
  const [formTitle, setFormTitle] = useState("");
  const [formSubjectId, setFormSubjectId] = useState<string>("");
  const [formPriority, setFormPriority] = useState<TaskPriority>("medium");
  const [formMinutes, setFormMinutes] = useState(60);
  const [formNotes, setFormNotes] = useState("");

  const [moveTargetTask, setMoveTargetTask] = useState<Task | null>(null);
  const [moveToDay, setMoveToDay] = useState<number>(assignment.current_day_number);

  const [splitTargetTask, setSplitTargetTask] = useState<Task | null>(null);
  const [splitText, setSplitText] = useState("");

  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeTitle, setMergeTitle] = useState("");

  const [deleteTargetTask, setDeleteTargetTask] = useState<Task | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const dayMap = useMemo(() => new Map(days.map((d) => [d.day_number, d])), [days]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const tasksByDay = useMemo(() => {
    const map = new Map<number, Task[]>();
    for (const day of days) {
      map.set(day.day_number, []);
    }
    for (const t of tasks) {
      if (t.deleted_at || t.status === "archived") continue;
      if (filterSubject !== "all" && t.subject_id !== filterSubject) continue;
      const list = map.get(t.day_number) ?? [];
      list.push(t);
      map.set(t.day_number, list);
    }
    for (const [k, list] of map.entries()) {
      list.sort((a, b) => a.position - b.position);
      map.set(k, list);
    }
    return map;
  }, [days, tasks, filterSubject]);

  const markSaving = async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    if (!isOnline) {
      setSaveState("failed");
      toast(
        locale === "ar" ? "لا يوجد اتصال — لم يتم حفظ التغيير." : "Offline — change was not saved.",
        "error"
      );
      return undefined;
    }
    setSaveState("saving");
    try {
      const res = await fn();
      setSaveState("saved");
      return res;
    } catch (err) {
      setSaveState("failed");
      toast(err instanceof Error ? err.message : dict.saveFailed, "error");
      return undefined;
    }
  };

  const persistDayPositions = async (dayNumber: number, ordered: Task[]) => {
    const targetDay = dayMap.get(dayNumber);
    if (!targetDay) return;
    const supabase = createClient();
    await Promise.all(
      ordered.map((task, idx) =>
        supabase
          .from("tasks")
          .update({ day_number: dayNumber, day_id: targetDay.id, position: idx })
          .eq("id", task.id)
      )
    );
  };

  const handleDragStart = (event: DragStartEvent) => {
    const found = tasks.find((t) => t.id === event.active.id);
    setActiveDragTask(found ?? null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDragTask(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const activeTask = tasks.find((t) => t.id === active.id);
    if (!activeTask) return;

    const overIdStr = String(over.id);
    const targetDayNumber = overIdStr.startsWith("day-")
      ? Number(overIdStr.replace("day-", ""))
      : tasks.find((t) => t.id === over.id)?.day_number ?? activeTask.day_number;

    const sourceDayNumber = activeTask.day_number;
    const prevTasks = tasks;

    if (sourceDayNumber === targetDayNumber) {
      const dayTasks = [...(tasksByDay.get(sourceDayNumber) ?? [])];
      const oldIdx = dayTasks.findIndex((t) => t.id === activeTask.id);
      const newIdx = overIdStr.startsWith("day-")
        ? dayTasks.length - 1
        : dayTasks.findIndex((t) => t.id === over.id);
      if (oldIdx < 0 || newIdx < 0 || oldIdx === newIdx) return;

      const reordered = arrayMove(dayTasks, oldIdx, newIdx).map((t, i) => ({ ...t, position: i }));
      setTasks((curr) =>
        curr.map((t) => {
          const match = reordered.find((r) => r.id === t.id);
          return match ?? t;
        })
      );

      const ok = await markSaving(() => persistDayPositions(sourceDayNumber, reordered));
      if (ok === undefined) setTasks(prevTasks);
    } else {
      const targetDay = dayMap.get(targetDayNumber);
      if (!targetDay) return;

      const sourceTasks = (tasksByDay.get(sourceDayNumber) ?? [])
        .filter((t) => t.id !== activeTask.id)
        .map((t, i) => ({ ...t, position: i }));
      const destTasks = [...(tasksByDay.get(targetDayNumber) ?? [])];
      const movedTask: Task = {
        ...activeTask,
        day_number: targetDayNumber,
        day_id: targetDay.id,
        position: destTasks.length,
      };
      destTasks.push(movedTask);

      setTasks((curr) =>
        curr.map((t) => {
          if (t.id === movedTask.id) return movedTask;
          const s = sourceTasks.find((x) => x.id === t.id);
          return s ?? t;
        })
      );

      const ok = await markSaving(async () => {
        await persistDayPositions(sourceDayNumber, sourceTasks);
        await persistDayPositions(targetDayNumber, destTasks);
        const supabase = createClient();
        await supabase.from("task_history").insert({
          task_id: activeTask.id,
          student_id: studentId,
          assignment_id: assignment.id,
          actor_id: studentId,
          action: "moved",
          from_day: sourceDayNumber,
          to_day: targetDayNumber,
        });
      });

      if (ok === undefined) setTasks(prevTasks);
    }
  };

  const openCreateModal = (dayNumber: number) => {
    setEditingTask(null);
    setFormDay(dayNumber);
    setFormTitle("");
    setFormSubjectId(subjects[0]?.id ?? "");
    setFormPriority("medium");
    setFormMinutes(60);
    setFormNotes("");
    setFormOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormDay(task.day_number);
    setFormTitle(task.title);
    setFormSubjectId(task.subject_id ?? "");
    setFormPriority(task.priority);
    setFormMinutes(task.estimated_minutes);
    setFormNotes(task.personal_notes ?? "");
    setFormOpen(true);
  };

  const handleSaveTaskForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const targetDay = dayMap.get(formDay);
    if (!targetDay) return;

    const supabase = createClient();
    if (editingTask) {
      await markSaving(async () => {
        const { data, error } = await supabase
          .from("tasks")
          .update({
            title: formTitle.trim(),
            subject_id: formSubjectId || null,
            priority: formPriority,
            estimated_minutes: formMinutes,
            personal_notes: formNotes.trim() || null,
            day_number: formDay,
            day_id: targetDay.id,
          })
          .eq("id", editingTask.id)
          .select("*")
          .single();
        if (error) throw error;
        setTasks((curr) => curr.map((t) => (t.id === editingTask.id ? (data as Task) : t)));
        setFormOpen(false);
      });
    } else {
      const nextPos = (tasksByDay.get(formDay) ?? []).length;
      await markSaving(async () => {
        const { data, error } = await supabase
          .from("tasks")
          .insert({
            assignment_id: assignment.id,
            student_id: studentId,
            day_id: targetDay.id,
            day_number: formDay,
            subject_id: formSubjectId || null,
            title: formTitle.trim(),
            personal_notes: formNotes.trim() || null,
            kind: "personal",
            priority: formPriority,
            status: "pending",
            estimated_minutes: formMinutes,
            position: nextPos,
            is_personal: true,
            original_day_number: formDay,
          })
          .select("*")
          .single();
        if (error) throw error;
        setTasks((curr) => [...curr, data as Task]);
        setFormOpen(false);
      });
    }
  };

  const handleToggleComplete = async (task: Task) => {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const completedAt = nextStatus === "completed" ? new Date().toISOString() : null;
    const prev = tasks;
    setTasks((curr) => curr.map((t) => (t.id === task.id ? { ...t, status: nextStatus, completed_at: completedAt } : t)));
    const ok = await markSaving(async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("tasks")
        .update({ status: nextStatus, completed_at: completedAt })
        .eq("id", task.id);
      if (error) throw error;
    });
    if (ok === undefined) setTasks(prev);
  };

  const handleMoveConfirm = async () => {
    if (!moveTargetTask) return;
    const targetDay = dayMap.get(moveToDay);
    if (!targetDay) return;
    const nextPos = (tasksByDay.get(moveToDay) ?? []).length;
    await markSaving(async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("tasks")
        .update({ day_number: moveToDay, day_id: targetDay.id, position: nextPos })
        .eq("id", moveTargetTask.id);
      if (error) throw error;
      setTasks((curr) =>
        curr.map((t) =>
          t.id === moveTargetTask.id ? { ...t, day_number: moveToDay, day_id: targetDay.id, position: nextPos } : t
        )
      );
      setMoveTargetTask(null);
    });
  };

  const handleSplitConfirm = async () => {
    if (!splitTargetTask) return;
    const parts = splitText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length < 2) {
      toast(locale === "ar" ? "أدخل مهمتين فرعيتين على الأقل (سطر لكل مهمة)." : "Enter at least 2 subtasks (one per line).", "error");
      return;
    }

    await markSaving(async () => {
      const supabase = createClient();
      const inserts = parts.map((title, idx) => ({
        assignment_id: assignment.id,
        student_id: studentId,
        day_id: splitTargetTask.day_id,
        day_number: splitTargetTask.day_number,
        subject_id: splitTargetTask.subject_id,
        parent_task_id: splitTargetTask.id,
        title,
        kind: "subtask",
        priority: splitTargetTask.priority,
        status: "pending",
        estimated_minutes: Math.max(15, Math.round(splitTargetTask.estimated_minutes / parts.length)),
        position: splitTargetTask.position + idx + 1,
        is_personal: true,
        original_day_number: splitTargetTask.day_number,
      }));
      const { data, error } = await supabase.from("tasks").insert(inserts).select("*");
      if (error) throw error;
      await supabase.from("tasks").update({ status: "archived" }).eq("id", splitTargetTask.id);
      await supabase.from("task_history").insert({
        task_id: splitTargetTask.id,
        student_id: studentId,
        assignment_id: assignment.id,
        actor_id: studentId,
        action: "split",
        from_day: splitTargetTask.day_number,
        to_day: splitTargetTask.day_number,
        details: { subtask_count: parts.length },
      });
      setTasks((curr) => [
        ...curr.map((t) => (t.id === splitTargetTask.id ? { ...t, status: "archived" as const } : t)),
        ...((data as Task[]) ?? []),
      ]);
      setSplitTargetTask(null);
      setSplitText("");
      toast(locale === "ar" ? "تم تقسيم المهمة بنجاح." : "Task split successfully.", "success");
    });
  };

  const handleMergeConfirm = async () => {
    const ids = Array.from(selectedIds);
    if (ids.length < 2 || !mergeTitle.trim()) return;
    const first = tasks.find((t) => t.id === ids[0]);
    if (!first) return;

    await markSaving(async () => {
      const supabase = createClient();
      const totalMins = tasks
        .filter((t) => ids.includes(t.id))
        .reduce((sum, t) => sum + t.estimated_minutes, 0);
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          assignment_id: assignment.id,
          student_id: studentId,
          day_id: first.day_id,
          day_number: first.day_number,
          subject_id: first.subject_id,
          merged_from_ids: ids,
          title: mergeTitle.trim(),
          kind: "merged",
          priority: first.priority,
          status: "pending",
          estimated_minutes: Math.min(600, totalMins),
          position: first.position,
          is_personal: true,
          original_day_number: first.day_number,
        })
        .select("*")
        .single();
      if (error) throw error;
      await supabase.from("tasks").update({ status: "archived" }).in("id", ids);
      setTasks((curr) => [
        ...curr.map((t) => (ids.includes(t.id) ? { ...t, status: "archived" as const } : t)),
        data as Task,
      ]);
      setSelectedIds(new Set());
      setMergeOpen(false);
      setMergeTitle("");
      toast(locale === "ar" ? "تم دمج المهام بنجاح." : "Tasks merged successfully.", "success");
    });
  };

  const handleDuplicate = async (task: Task) => {
    await markSaving(async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          assignment_id: assignment.id,
          student_id: studentId,
          day_id: task.day_id,
          day_number: task.day_number,
          subject_id: task.subject_id,
          title: `${task.title} (${locale === "ar" ? "نسخة" : "copy"})`,
          priority: task.priority,
          kind: "personal",
          status: "pending",
          estimated_minutes: task.estimated_minutes,
          position: task.position + 1,
          is_personal: true,
          original_day_number: task.day_number,
        })
        .select("*")
        .single();
      if (error) throw error;
      setTasks((curr) => [...curr, data as Task]);
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetTask) return;
    await markSaving(async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("tasks")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", deleteTargetTask.id);
      if (error) throw error;
      setTasks((curr) => curr.filter((t) => t.id !== deleteTargetTask.id));
      setDeleteTargetTask(null);
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((curr) => {
      const next = new Set(curr);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.planner}</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {locale === "ar"
              ? "اسحب المهام بين الأيام أو داخل نفس اليوم. جميع التغييرات تُحفظ تلقائياً في نسختك الخاصة فقط."
              : "Drag tasks between days or reorder within a day. Changes auto-save strictly to your personal copy."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Save Status Badge */}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
              saveState === "saving" && "border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
              saveState === "saved" && "border-[#22A06B]/40 bg-[#22A06B]/10 text-[#22A06B]",
              saveState === "failed" && "border-rose-300 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
              saveState === "idle" && "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]"
            )}
          >
            {saveState === "saving" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saveState === "saved" && <Save className="h-3.5 w-3.5" />}
            {saveState === "failed" && <AlertCircle className="h-3.5 w-3.5" />}
            {saveState === "saving"
              ? dict.saving
              : saveState === "saved"
                ? dict.saved
                : saveState === "failed"
                  ? dict.saveFailed
                  : locale === "ar"
                    ? "حفظ تلقائي"
                    : "Auto-save"}
          </span>

          {selectedIds.size >= 2 && (
            <Button
              variant="gold"
              size="sm"
              onClick={() => {
                setMergeTitle(
                  locale === "ar"
                    ? `مهام مدمجة (${selectedIds.size})`
                    : `Merged tasks (${selectedIds.size})`
                );
                setMergeOpen(true);
              }}
            >
              <Merge className="h-3.5 w-3.5" />
              {dict.student.mergeTasks} ({selectedIds.size})
            </Button>
          )}

          <Button variant="primary" size="sm" onClick={() => openCreateModal(assignment.current_day_number)}>
            <Plus className="h-3.5 w-3.5" />
            {dict.student.addTask}
          </Button>
        </div>
      </div>

      {/* Subject Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterSubject("all")}
          className={cn(
            "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
            filterSubject === "all"
              ? "bg-[#14213D] text-white dark:bg-[#FFC83D] dark:text-[#14213D]"
              : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
          )}
        >
          {locale === "ar" ? "كل المواد" : "All Subjects"}
        </button>
        {subjects.map((subject) => (
          <button
            key={subject.id}
            type="button"
            onClick={() => setFilterSubject(subject.id)}
            className={cn(
              "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              filterSubject === subject.id
                ? "ring-2 ring-[#FFC83D]"
                : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            )}
            style={
              filterSubject === subject.id
                ? { backgroundColor: `${subject.color_hex}20`, color: subject.color_hex }
                : undefined
            }
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: subject.color_hex }} />
            {locale === "ar" ? subject.name_ar : subject.name_en}
          </button>
        ))}
      </div>

      {/* Drag and Drop Grid */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {days.map((day) => (
            <DayDropColumn
              key={day.id}
              day={day}
              isCurrent={day.day_number === assignment.current_day_number}
              startDate={assignment.start_date}
              locale={locale}
              tasks={tasksByDay.get(day.day_number) ?? []}
              subjectMap={subjectMap}
              selectedIds={selectedIds}
              onSelectToggle={toggleSelect}
              onAddClick={openCreateModal}
              onToggleComplete={handleToggleComplete}
              onEdit={openEditModal}
              onMove={(t) => {
                setMoveTargetTask(t);
                setMoveToDay(t.day_number);
              }}
              onSplit={(t) => {
                setSplitTargetTask(t);
                setSplitText("");
              }}
              onDuplicate={handleDuplicate}
              onDelete={setDeleteTargetTask}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDragTask ? (
            <Card className="w-60 border-[#FFC83D] p-3 shadow-2xl">
              <p className="text-xs font-bold text-[var(--text-primary)]">{activeDragTask.title}</p>
            </Card>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Create / Edit Task Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTask ? dict.edit : dict.student.addTask}
      >
        <form onSubmit={handleSaveTaskForm} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
              {locale === "ar" ? "عنوان المهمة" : "Task title"}
            </label>
            <input
              type="text"
              required
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                {locale === "ar" ? "اليوم" : "Day"}
              </label>
              <select
                value={formDay}
                onChange={(e) => setFormDay(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
              >
                {days.map((d) => (
                  <option key={d.id} value={d.day_number}>
                    Day {d.day_number}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                {locale === "ar" ? "المادة" : "Subject"}
              </label>
              <select
                value={formSubjectId}
                onChange={(e) => setFormSubjectId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
              >
                <option value="">{locale === "ar" ? "بدون مادة" : "None"}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {locale === "ar" ? s.name_ar : s.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                {locale === "ar" ? "الأولوية" : "Priority"}
              </label>
              <select
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value as TaskPriority)}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
              >
                {(["low", "medium", "high", "critical"] as const).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p][locale]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
                {locale === "ar" ? "المدة (دقيقة)" : "Duration (min)"}
              </label>
              <input
                type="number"
                min={0}
                max={600}
                value={formMinutes}
                onChange={(e) => setFormMinutes(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-primary)]">
              {locale === "ar" ? "ملاحظات شخصية" : "Personal notes"}
            </label>
            <textarea
              rows={3}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              {dict.cancel}
            </Button>
            <Button type="submit" variant="primary">
              {dict.save}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Move Task Modal */}
      <Modal
        open={Boolean(moveTargetTask)}
        onClose={() => setMoveTargetTask(null)}
        title={dict.student.moveTask}
        description={moveTargetTask?.title}
      >
        <div className="space-y-4">
          <select
            value={moveToDay}
            onChange={(e) => setMoveToDay(Number(e.target.value))}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
          >
            {days.map((d) => (
              <option key={d.id} value={d.day_number}>
                Day {d.day_number} ({formatRelativeDate(assignment.start_date, d.day_number, locale)})
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMoveTargetTask(null)}>
              {dict.cancel}
            </Button>
            <Button variant="primary" onClick={handleMoveConfirm}>
              {dict.confirm}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Split Task Modal */}
      <Modal
        open={Boolean(splitTargetTask)}
        onClose={() => setSplitTargetTask(null)}
        title={dict.student.splitTask}
        description={splitTargetTask?.title}
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            {locale === "ar"
              ? "اكتب كل مهمة فرعية في سطر منفصل. سيتم حفظ العلاقة بالمهمة الأصلية."
              : "Enter one subtask per line. The parent task relationship will be preserved."}
          </p>
          <textarea
            rows={5}
            value={splitText}
            onChange={(e) => setSplitText(e.target.value)}
            placeholder={"Lesson 3\nLesson 4\nWriting"}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSplitTargetTask(null)}>
              {dict.cancel}
            </Button>
            <Button variant="gold" onClick={handleSplitConfirm}>
              {dict.student.splitTask}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Merge Tasks Modal */}
      <Modal open={mergeOpen} onClose={() => setMergeOpen(false)} title={dict.student.mergeTasks}>
        <div className="space-y-4">
          <input
            type="text"
            value={mergeTitle}
            onChange={(e) => setMergeTitle(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setMergeOpen(false)}>
              {dict.cancel}
            </Button>
            <Button variant="gold" onClick={handleMergeConfirm}>
              {dict.student.mergeTasks}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTargetTask)}
        onClose={() => setDeleteTargetTask(null)}
        onConfirm={handleDeleteConfirm}
        title={dict.delete}
        body={deleteTargetTask?.title ?? ""}
        confirmLabel={dict.delete}
        cancelLabel={dict.cancel}
        variant="danger"
      />
    </div>
  );
}
