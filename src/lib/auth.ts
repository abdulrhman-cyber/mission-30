import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export const getSessionProfile = cache(async (): Promise<{
  configured: boolean;
  userId: string | null;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  profile: Profile | null;
}> => {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { configured: false, userId: null, email: null, fullName: null, avatarUrl: null, profile: null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { configured: true, userId: null, email: null, fullName: null, avatarUrl: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    configured: true,
    userId: user.id,
    email: user.email ?? null,
    fullName: (user.user_metadata?.full_name as string | undefined) ?? (user.user_metadata?.name as string | undefined) ?? null,
    avatarUrl: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    profile: (profile as Profile | null) ?? null,
  };
});

export async function requireRole(allowedRoles: UserRole[]): Promise<Profile> {
  const session = await getSessionProfile();

  if (!session.configured) {
    redirect("/login?reason=config_missing");
  }

  if (!session.userId) {
    redirect("/login");
  }

  if (!session.profile) {
    redirect("/onboarding");
  }

  if (session.profile.status === "suspended") {
    redirect("/login?reason=suspended");
  }

  if (!allowedRoles.includes(session.profile.role)) {
    if (session.profile.role === "super_admin") redirect("/admin");
    if (session.profile.role === "parent") redirect("/parent");
    redirect("/student");
  }

  return session.profile;
}
