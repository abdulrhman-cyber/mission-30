"use client";

import { useMemo, useState } from "react";
import { FileText, Plus, Search, Trash2, Pencil, Lock, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SubjectBadge } from "@/components/ui/badge";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { Note, Subject, Task } from "@/types/database";

export function NotesClient({
  ownerId,
  initialNotes,
  subjects,
  tasks,
}: {
  ownerId: string;
  initialNotes: Note[];
  subjects: Subject[];
  tasks: Pick<Task, "id" | "title" | "day_number">[];
}) {
  const { locale, dict, toast } = useApp();
  const [notes, setNotes] = useState<Note[]>(initialNotes);
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [shared, setShared] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (subjectFilter !== "all" && n.subject_id !== subjectFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
      }
      return true;
    });
  }, [notes, subjectFilter, query]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setContent("");
    setSubjectId("");
    setTaskId("");
    setShared(false);
    setModalOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setSubjectId(note.subject_id ?? "");
    setTaskId(note.task_id ?? "");
    setShared(note.is_shared_with_parents);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const payload = {
        title: title.trim(),
        content,
        subject_id: subjectId || null,
        task_id: taskId || null,
        is_shared_with_parents: shared,
      };
      if (editing) {
        const { data, error } = await supabase
          .from("notes")
          .update(payload)
          .eq("id", editing.id)
          .select("*")
          .single();
        if (error) throw error;
        setNotes((curr) => curr.map((n) => (n.id === editing.id ? (data as Note) : n)));
      } else {
        const { data, error } = await supabase
          .from("notes")
          .insert({ ...payload, owner_id: ownerId })
          .select("*")
          .single();
        if (error) throw error;
        setNotes((curr) => [data as Note, ...curr]);
      }
      setModalOpen(false);
      toast(dict.saved, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : dict.saveFailed, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const supabase = createClient();
      const { error } = await supabase.from("notes").delete().eq("id", deleteTarget.id);
      if (error) throw error;
      setNotes((curr) => curr.filter((n) => n.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast(locale === "ar" ? "تم حذف الملاحظة" : "Note deleted", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.notes}</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {locale === "ar"
              ? "ملاحظاتك خاصة بك ما لم تختر مشاركتها مع ولي الأمر."
              : "Notes remain strictly private unless you explicitly share them with linked parents."}
          </p>
        </div>
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          {locale === "ar" ? "ملاحظة جديدة" : "New Note"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder={dict.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ps-9 pe-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
        >
          <option value="all">{locale === "ar" ? "كل المواد" : "All subjects"}</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {locale === "ar" ? s.name_ar : s.name_en}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={locale === "ar" ? "لا توجد ملاحظات" : "No notes yet"}
          description={
            locale === "ar"
              ? "سجّل ملخصاتك وأسئلتك وربطها بالمواد والمهام."
              : "Capture summaries and questions linked to subjects and tasks."
          }
          action={
            <Button variant="gold" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {locale === "ar" ? "إنشاء ملاحظة" : "Create note"}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((note) => (
            <Card key={note.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <SubjectBadge
                    subject={note.subject_id ? subjectMap.get(note.subject_id) : null}
                    locale={locale}
                  />
                  <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                    {note.is_shared_with_parents ? (
                      <>
                        <Eye className="h-3 w-3 text-[#22A06B]" />
                        {locale === "ar" ? "مشتركة" : "Shared"}
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        {locale === "ar" ? "خاصة" : "Private"}
                      </>
                    )}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-bold text-[var(--text-primary)]">{note.title}</h3>
                <p className="mt-1.5 line-clamp-4 flex-1 whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-secondary)]">
                  {note.content}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(note.updated_at, locale)}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(note)}
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(note)}
                      className="cursor-pointer rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? dict.edit : dict.create}>
        <form onSubmit={handleSave} className="space-y-4">
          <input
            type="text"
            required
            placeholder={locale === "ar" ? "عنوان الملاحظة" : "Note title"}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
          />
          <textarea
            rows={6}
            placeholder={locale === "ar" ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
            >
              <option value="">{locale === "ar" ? "المادة (اختياري)" : "Subject (optional)"}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {locale === "ar" ? s.name_ar : s.name_en}
                </option>
              ))}
            </select>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 text-sm"
            >
              <option value="">{locale === "ar" ? "ربط بمهمة (اختياري)" : "Link task (optional)"}</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  Day {t.day_number}: {t.title.slice(0, 40)}
                </option>
              ))}
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={shared}
              onChange={(e) => setShared(e.target.checked)}
              className="accent-[#14213D]"
            />
            {locale === "ar" ? "مشاركة هذه الملاحظة مع ولي الأمر المرتبط" : "Share this note with linked parents"}
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              {dict.cancel}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {dict.save}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={dict.delete}
        body={deleteTarget?.title ?? ""}
        confirmLabel={dict.delete}
        cancelLabel={dict.cancel}
        variant="danger"
      />
    </div>
  );
}
