import { redirect } from "next/navigation";
import { LoginClient } from "@/components/auth/login-client";
import { getSessionProfile } from "@/lib/auth";
import { ROLE_HOME_ROUTE } from "@/lib/constants";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; next?: string }>;
}) {
  const params = await searchParams;
  const session = await getSessionProfile();

  if (session.configured && session.profile && session.profile.status === "active") {
    redirect(ROLE_HOME_ROUTE[session.profile.role]);
  }

  return (
    <LoginClient
      configured={session.configured}
      reason={params.reason}
      nextPath={params.next}
    />
  );
}
