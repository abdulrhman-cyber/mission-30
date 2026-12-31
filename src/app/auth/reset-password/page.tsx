"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { locale, toast } = useApp();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(locale === "ar" ? "كلمة المرور يجب ألا تقل عن 8 أحرف." : "Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError(locale === "ar" ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      toast(
        locale === "ar" ? "تم تحديث كلمة المرور بنجاح!" : "Password updated successfully!",
        "success"
      );
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <Card className="w-full max-w-md">
        <CardContent className="p-8">
          <div className="mb-6 flex justify-center">
            <BrandLogo size="md" showSubtitle />
          </div>
          <h1 className="text-center text-xl font-bold text-[var(--text-primary)]">
            {locale === "ar" ? "تعيين كلمة مرور جديدة" : "Set a New Password"}
          </h1>
          <form onSubmit={handleUpdate} className="mt-6 space-y-4">
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={locale === "ar" ? "كلمة المرور الجديدة" : "New password"}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
            />
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={locale === "ar" ? "تأكيد كلمة المرور" : "Confirm password"}
              className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
            />
            {error && (
              <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </div>
            )}
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              <KeyRound className="h-4 w-4" />
              {locale === "ar" ? "حفظ كلمة المرور" : "Save Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
