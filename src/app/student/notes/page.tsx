import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NotesClient } from "@/components/student/notes-client";
import type { Note, Subject, Task } from "@/types/database";

export default async function StudentNotesPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [notesRes, subjectsRes, tasksRes] = await Promise.all([
    supabase
      .from("notes")
      .select("*")
      .eq("owner_id", profile.id)
      .order("updated_at", { ascending: false }),
    supabase.from("subjects").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("tasks")
      .select("id, title, day_number")
      .eq("student_id", profile.id)
      .is("deleted_at", null)
      .order("day_number", { ascending: true })
      .limit(100),
  ]);

  return (
    <NotesClient
      ownerId={profile.id}
      initialNotes={(notesRes.data as Note[] | null) ?? []}
      subjects={(subjectsRes.data as Subject[] | null) ?? []}
      tasks={(tasksRes.data as Pick<Task, "id" | "title" | "day_number">[] | null) ?? []}
    />
  );
}
