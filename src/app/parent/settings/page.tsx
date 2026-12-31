import { requireRole } from "@/lib/auth";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default async function ParentSettingsPage() {
  const profile = await requireRole(["parent"]);
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">إعدادات ولي الأمر</h1>
      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">معلومات الحساب</h2>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><span className="text-[var(--text-muted)]">الاسم:</span> {profile.full_name}</p>
          <p><span className="text-[var(--text-muted)]">البريد الإلكتروني:</span> {profile.email}</p>
          <p className="text-xs text-[var(--text-muted)]">
            يمكنك تبديل اللغة والمظهر من الشريط العلوي في أي وقت.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
