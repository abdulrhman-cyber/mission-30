import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { EncouragementMessage } from "@/types/database";

export default async function ParentEncouragementPage() {
  const profile = await requireRole(["parent"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("encouragement_messages")
    .select("*")
    .eq("parent_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const messages = (data as EncouragementMessage[] | null) ?? [];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">رسائل التشجيع المرسلة</h1>
      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">السجل</h2>
        </CardHeader>
        <CardContent className="space-y-3">
          {messages.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">لم يتم إرسال رسائل تشجيعية بعد. يمكنك إرسالها من النظرة العامة.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]/60 p-4">
                <p className="text-sm text-[var(--text-primary)]">{m.message}</p>
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {new Date(m.created_at).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
