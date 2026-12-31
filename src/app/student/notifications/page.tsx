import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { NotificationsClient } from "@/components/student/notifications-client";
import type { AppNotification } from "@/types/database";

export default async function StudentNotificationsPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <NotificationsClient
      userId={profile.id}
      initialNotifications={(data as AppNotification[] | null) ?? []}
    />
  );
}
