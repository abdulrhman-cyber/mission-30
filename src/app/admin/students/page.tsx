import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminUsersClient } from "@/components/admin/admin-users-client";
import type { Profile } from "@/types/database";

export default async function AdminStudentsPage() {
  await requireRole(["super_admin"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("role", "student")
    .order("created_at", { ascending: false });

  return (
    <AdminUsersClient
      title="إدارة الطلاب / Students"
      initialUsers={(data as Profile[] | null) ?? []}
    />
  );
}
