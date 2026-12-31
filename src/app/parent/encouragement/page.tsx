import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ParentEncouragementClient } from "@/components/parent/parent-encouragement-client";
import type { EncouragementMessage } from "@/types/database";

export default async function ParentEncouragementPage() {
  const profile = await requireRole(["parent"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [messagesRes, activeLinkRes] = await Promise.all([
    supabase
      .from("encouragement_messages")
      .select("*")
      .eq("parent_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("parent_student_links")
      .select("student_id")
      .eq("parent_id", profile.id)
      .eq("status", "active")
      .limit(1)
      .maybeSingle(),
  ]);

  let linkedStudentName: string | null = null;
  const linkedStudentId = activeLinkRes.data?.student_id ?? null;

  if (linkedStudentId) {
    const { data: studentProfile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", linkedStudentId)
      .maybeSingle();
    linkedStudentName = studentProfile?.full_name ?? null;
  }

  return (
    <ParentEncouragementClient
      parentId={profile.id}
      linkedStudentId={linkedStudentId}
      linkedStudentName={linkedStudentName}
      initialMessages={(messagesRes.data as EncouragementMessage[] | null) ?? []}
    />
  );
}
