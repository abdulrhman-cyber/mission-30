"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, KeyRound, Shield, UserCheck, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import type {
  NotificationPreferences,
  ParentStudentLink,
  Profile,
} from "@/types/database";

export function StudentSettingsClient({
  profile,
  initialLinks,
  initialPrefs,
}: {
  profile: Profile;
  initialLinks: ParentStudentLink[];
  initialPrefs: NotificationPreferences | null;
}) {
  const router = useRouter();
  const { locale, setLocale, theme, setTheme, dict, toast } = useApp();
  const [links, setLinks] = useState<ParentStudentLink[]>(initialLinks);
  const [generatedCode, setGeneratedCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const [prefs, setPrefs] = useState<NotificationPreferences>(
    initialPrefs ?? {
      user_id: profile.id,
      task_completed: false,
      parent_messages: true,
      plan_updates: true,
      connection_requests: true,
      admin_announcements: true,
    }
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  const handleGenerateCode = async () => {
    setGenerating(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("create_parent_invitation", { p_expires_hours: 48 });
      if (error) {
        toast(error.message, "error");
        return;
      }
      const result = data as { code: string; expires_at: string };
      setGeneratedCode({ code: result.code, expiresAt: result.expires_at });
      toast(locale === "ar" ? "تم إنشاء رمز دعوة آمن." : "Secure invitation code generated.", "success");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Failed to generate code";
      toast(msg, "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyCode = async () => {
    if (!generatedCode) return;
    await navigator.clipboard.writeText(generatedCode.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleRespondLink = async (linkId: string, approve: boolean) => {
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("respond_to_parent_link", {
        p_link_id: linkId,
        p_approve: approve,
      });
      if (error) throw error;
      setLinks((curr) =>
        curr.map((l) => (l.id === linkId ? { ...l, status: approve ? "active" : "rejected" } : l))
      );
      toast(
        approve
          ? locale === "ar"
            ? "تمت الموافقة على ربط ولي الأمر."
            : "Parent connection approved."
          : locale === "ar"
            ? "تم رفض الطلب."
            : "Connection request rejected.",
        "success"
      );
    } catch (err) {
      toast(err instanceof Error ? err.message : "Action failed", "error");
    }
  };

  const handleRevokeLink = async (linkId: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("parent_student_links")
        .update({ status: "revoked", revoked_at: new Date().toISOString() })
        .eq("id", linkId);
      if (error) throw error;
      setLinks((curr) => curr.map((l) => (l.id === linkId ? { ...l, status: "revoked" } : l)));
      toast(locale === "ar" ? "تم إلغاء الربط." : "Connection revoked.", "success");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Revoke failed", "error");
    }
  };

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("notification_preferences").upsert({
        user_id: profile.id,
        task_completed: prefs.task_completed,
        parent_messages: prefs.parent_messages,
        plan_updates: prefs.plan_updates,
        connection_requests: prefs.connection_requests,
        admin_announcements: prefs.admin_announcements,
      });
      if (error) throw error;
      toast(dict.saved, "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : dict.saveFailed, "error");
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.settings}</h1>

      {/* Parent Connection */}
      <Card>
        <CardHeader>
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <KeyRound className="h-4 w-4 text-[#D99B00]" />
              {locale === "ar" ? "إدارة ربط ولي الأمر" : "Parent Account Connection"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {locale === "ar"
                ? "أنشئ رمز دعوة مؤقت (صالح لمرة واحدة لمدة 48 ساعة). لن يتمكن ولي الأمر من رؤية تقدمك إلا بعد موافقتك."
                : "Generate a one-time invitation code valid for 48 hours. Access is only granted after your approval."}
            </p>
          </div>
          <Button variant="gold" size="sm" loading={generating} onClick={handleGenerateCode}>
            {locale === "ar" ? "إنشاء رمز دعوة" : "Generate Code"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {generatedCode && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FFC83D] bg-[#FFC83D]/15 px-4 py-3">
              <div>
                <p className="text-[11px] font-semibold text-[#14213D] dark:text-[#FFC83D]">
                  {locale === "ar" ? "شارك هذا الرمز مع ولي الأمر:" : "Share this code with your parent:"}
                </p>
                <p className="font-display mt-0.5 text-2xl font-extrabold tracking-widest text-[#14213D] dark:text-white">
                  {generatedCode.code}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleCopyCode}>
                {copied ? <Check className="h-3.5 w-3.5 text-[#22A06B]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? (locale === "ar" ? "تم النسخ" : "Copied") : (locale === "ar" ? "نسخ" : "Copy")}
              </Button>
            </div>
          )}

          {links.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              {locale === "ar" ? "لا توجد حسابات أولياء أمور مرتبطة حالياً." : "No parent accounts linked yet."}
            </p>
          ) : (
            <div className="space-y-2.5">
              {links.map((link) => (
                <div
                  key={link.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]/50 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {link.parent_profile?.full_name ?? "Parent"}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">{link.parent_profile?.email}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {link.status === "pending" && (
                      <>
                        <Button variant="primary" size="sm" onClick={() => handleRespondLink(link.id, true)}>
                          <UserCheck className="h-3.5 w-3.5" />
                          {locale === "ar" ? "موافقة" : "Approve"}
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => handleRespondLink(link.id, false)}>
                          <UserX className="h-3.5 w-3.5" />
                          {locale === "ar" ? "رفض" : "Reject"}
                        </Button>
                      </>
                    )}
                    {link.status === "active" && (
                      <>
                        <span className="rounded-full bg-[#22A06B]/15 px-2.5 py-0.5 text-xs font-semibold text-[#22A06B]">
                          {locale === "ar" ? "مرتبط" : "Active"}
                        </span>
                        <Button variant="secondary" size="sm" onClick={() => handleRevokeLink(link.id)}>
                          {locale === "ar" ? "إلغاء الربط" : "Revoke"}
                        </Button>
                      </>
                    )}
                    {(link.status === "revoked" || link.status === "rejected") && (
                      <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {link.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appearance & Language */}
      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {dict.language} & {dict.theme}
          </h2>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {dict.language}
            </label>
            <div className="flex gap-2">
              <Button variant={locale === "ar" ? "primary" : "secondary"} size="sm" onClick={() => setLocale("ar")}>
                العربية (RTL)
              </Button>
              <Button variant={locale === "en" ? "primary" : "secondary"} size="sm" onClick={() => setLocale("en")}>
                English (LTR)
              </Button>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
              {dict.theme}
            </label>
            <div className="flex gap-2">
              {(["light", "dark", "system"] as const).map((t) => (
                <Button key={t} variant={theme === t ? "primary" : "secondary"} size="sm" onClick={() => setTheme(t)}>
                  {dict[t]}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <Shield className="h-4 w-4 text-[#22A06B]" />
            {locale === "ar" ? "تفضيلات الإشعارات" : "Notification Preferences"}
          </h2>
          <Button variant="primary" size="sm" loading={savingPrefs} onClick={handleSavePrefs}>
            {dict.save}
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(
            [
              ["parent_messages", locale === "ar" ? "رسائل التشجيع من ولي الأمر" : "Parent encouragement messages"],
              ["connection_requests", locale === "ar" ? "طلبات ربط أولياء الأمور" : "Parent connection requests"],
              ["plan_updates", locale === "ar" ? "نشر خطط دراسية جديدة" : "New published study plans"],
              ["admin_announcements", locale === "ar" ? "إعلانات الإدارة المهمة" : "Administrative announcements"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-4 py-3 text-sm">
              <span className="text-[var(--text-primary)]">{label}</span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => setPrefs((curr) => ({ ...curr, [key]: e.target.checked }))}
                className="h-4 w-4 accent-[#14213D]"
              />
            </label>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
