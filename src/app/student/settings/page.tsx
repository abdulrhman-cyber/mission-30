import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StudentSettingsClient } from "@/components/student/student-settings-client";
import type { NotificationPreferences, ParentStudentLink, Profile } from "@/types/database";

export default async function StudentSettingsPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const [linksRes, prefsRes] = await Promise.all([
    supabase
      .from("parent_student_links")
      .select("*")
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", profile.id)
      .maybeSingle(),
  ]);

  const rawLinks = (linksRes.data as ParentStudentLink[] | null) ?? [];
  const parentIds = Array.from(new Set(rawLinks.map((l) => l.parent_id)));
  let parentProfileMap = new Map<string, Pick<Profile, "id" | "full_name" | "email" | "avatar_url">>();

  if (parentIds.length > 0) {
    const { data: parentProfiles } = await supabase
      .from("profiles")
      .select("id, full_name, email, avatar_url")
      .in("id", parentIds);
    parentProfileMap = new Map(
      ((parentProfiles as Pick<Profile, "id" | "full_name" | "email" | "avatar_url">[] | null) ?? []).map(
        (p) => [p.id, p]
      )
    );
  }

  const enrichedLinks: ParentStudentLink[] = rawLinks.map((link) => ({
    ...link,
    parent_profile: parentProfileMap.get(link.parent_id) ?? null,
  }));

  return (
    <StudentSettingsClient
      profile={profile}
      initialLinks={enrichedLinks}
      initialPrefs={(prefsRes.data as NotificationPreferences | null) ?? null}
    />
  );
}
