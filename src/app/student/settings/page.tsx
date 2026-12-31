import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StudentSettingsClient } from "@/components/student/student-settings-client";
import type { NotificationPreferences, ParentStudentLink } from "@/types/database";

export default async function StudentSettingsPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [linksRes, prefsRes] = await Promise.all([
    supabase
      .from("parent_student_links")
      .select("*, parent_profile:profiles!parent_student_links_parent_id_fkey(id, full_name, email, avatar_url)")
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", profile.id)
      .maybeSingle(),
  ]);

  return (
    <StudentSettingsClient
      profile={profile}
      initialLinks={(linksRes.data as ParentStudentLink[] | null) ?? []}
      initialPrefs={(prefsRes.data as NotificationPreferences | null) ?? null}
    />
  );
}
