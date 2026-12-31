import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ROLE_HOME_ROUTE } from "@/lib/constants";
import type { UserRole } from "@/types/database";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?reason=oauth_error`);
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/login?reason=config_missing`);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?reason=oauth_error`);
  }

  // Password recovery links go straight to the reset password page
  if (next === "/auth/reset-password") {
    return NextResponse.redirect(`${origin}/auth/reset-password`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  if (profile.status === "suspended") {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?reason=suspended`);
  }

  const role = profile.role as UserRole;
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const destination = safeNext ?? ROLE_HOME_ROUTE[role];

  return NextResponse.redirect(`${origin}${destination}`);
}
