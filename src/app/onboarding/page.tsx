import { redirect } from "next/navigation";
import { OnboardingClient } from "@/components/auth/onboarding-client";
import { getSessionProfile } from "@/lib/auth";
import { ROLE_HOME_ROUTE } from "@/lib/constants";

export default async function OnboardingPage() {
  const session = await getSessionProfile();

  if (!session.configured) {
    redirect("/login?reason=config_missing");
  }
  if (!session.userId) {
    redirect("/login");
  }
  if (session.profile) {
    redirect(ROLE_HOME_ROUTE[session.profile.role]);
  }

  return (
    <OnboardingClient
      defaultName={session.fullName ?? ""}
      email={session.email ?? ""}
    />
  );
}
