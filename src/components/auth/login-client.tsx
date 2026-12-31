"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Globe, KeyRound, Mail, Moon, ShieldAlert, Sun } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup" | "reset";

export function LoginClient({
  configured,
  reason,
  nextPath,
}: {
  configured: boolean;
  reason?: string;
  nextPath?: string;
}) {
  const router = useRouter();
  const { locale, setLocale, theme, setTheme, dict, toast } = useApp();
  const [loading, setLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(
    reason === "oauth_error" ? dict.auth.oauthError : null
  );

  const handleGoogleLogin = async () => {
    setError(null);
    setInfoMessage(null);
    if (!configured) {
      setError(dict.auth.configMissingBody);
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const redirectTo = `${origin}/auth/callback${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`;

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account",
          },
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setLoading(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.oauthError);
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    if (!configured) {
      setError(dict.auth.configMissingBody);
      return;
    }

    setEmailLoading(true);
    try {
      const supabase = createClient();
      const origin = window.location.origin;

      if (mode === "reset") {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
        });
        if (resetError) throw resetError;
        setInfoMessage(
          locale === "ar"
            ? "تم إرسال رابط تعيين/إعادة تعيين كلمة المرور إلى بريدك الإلكتروني."
            : "A password setup/reset link has been sent to your email."
        );
      } else if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;
        setInfoMessage(
          locale === "ar"
            ? "تم إنشاء الحساب! تحقق من بريدك الإلكتروني لتأكيده ثم سجّل الدخول."
            : "Account created! Check your email to confirm, then sign in."
        );
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        toast(locale === "ar" ? "تم تسجيل الدخول بنجاح" : "Signed in successfully", "success");
        router.push(nextPath && nextPath.startsWith("/") ? nextPath : "/student");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.auth.oauthError);
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-page)]">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link href="/">
          <BrandLogo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Globe className="h-3.5 w-3.5" />
            {locale === "ar" ? "EN" : "عربي"}
          </button>
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md border-[var(--border-subtle)] shadow-[0_12px_40px_rgba(20,33,61,0.06)]">
          <CardContent className="p-7 sm:p-8">
            <div className="mb-6 flex justify-center">
              <BrandLogo size="lg" showSubtitle />
            </div>

            <h1 className="text-center text-xl font-bold text-[var(--text-primary)]">
              {dict.auth.welcomeTitle}
            </h1>
            <p className="mt-2 text-center text-sm leading-relaxed text-[var(--text-secondary)]">
              {dict.auth.welcomeSub}
            </p>

            {(!configured || reason === "config_missing") && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-300/60 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">{dict.auth.configMissingTitle}</p>
                  <p className="mt-1">{dict.auth.configMissingBody}</p>
                </div>
              </div>
            )}

            {reason === "suspended" && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-300/60 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">{dict.auth.suspendedTitle}</p>
                  <p className="mt-1">{dict.auth.suspendedBody}</p>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-5 rounded-xl border border-rose-300/60 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mt-5 rounded-xl border border-[#22A06B]/40 bg-[#22A06B]/10 px-3.5 py-2.5 text-xs font-medium text-[#22A06B]">
                {infoMessage}
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              className="mt-6 w-full"
              loading={loading}
              disabled={!configured}
              onClick={handleGoogleLogin}
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{dict.signInGoogle}</span>
            </Button>

            {/* Optional Email / Password & Password Reset */}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowEmailForm((v) => !v);
                  setError(null);
                  setInfoMessage(null);
                }}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>
                  {locale === "ar"
                    ? "الدخول بالبريد الإلكتروني أو تعيين/إعادة تعيين كلمة المرور"
                    : "Use email & password / reset password"}
                </span>
              </button>

              {showEmailForm && (
                <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)]/60 p-4">
                  <div className="flex gap-1.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setMode("signin")}
                      className={`flex-1 cursor-pointer rounded-lg py-1.5 ${
                        mode === "signin"
                          ? "bg-[#14213D] text-white dark:bg-[#FFC83D] dark:text-[#14213D]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {locale === "ar" ? "دخول" : "Sign in"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("signup")}
                      className={`flex-1 cursor-pointer rounded-lg py-1.5 ${
                        mode === "signup"
                          ? "bg-[#14213D] text-white dark:bg-[#FFC83D] dark:text-[#14213D]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {locale === "ar" ? "حساب جديد" : "Sign up"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("reset")}
                      className={`flex-1 cursor-pointer rounded-lg py-1.5 ${
                        mode === "reset"
                          ? "bg-[#14213D] text-white dark:bg-[#FFC83D] dark:text-[#14213D]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {locale === "ar" ? "إعادة تعيين" : "Reset"}
                    </button>
                  </div>

                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
                  />

                  {mode !== "reset" && (
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={locale === "ar" ? "كلمة المرور (8 أحرف على الأقل)" : "Password (min 8 chars)"}
                      className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
                    />
                  )}

                  <Button type="submit" variant="gold" size="md" className="w-full" loading={emailLoading}>
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>
                      {mode === "reset"
                        ? locale === "ar"
                          ? "إرسال رابط تعيين كلمة المرور"
                          : "Send password reset link"
                        : mode === "signup"
                          ? locale === "ar"
                            ? "إنشاء حساب"
                            : "Create account"
                          : locale === "ar"
                            ? "تسجيل الدخول"
                            : "Sign in"}
                    </span>
                  </Button>
                </form>
              )}
            </div>

            <p className="mt-5 text-center text-[11px] leading-relaxed text-[var(--text-muted)]">
              {locale === "ar"
                ? "يتم التحقق من الصلاحيات والأدوار عبر الخادم وسياسات RLS. لا يمكن لأي مستخدم تعيين نفسه مديراً للنظام."
                : "Roles and permissions are strictly enforced server-side via PostgreSQL RLS. Admin privileges cannot be self-assigned."}
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
