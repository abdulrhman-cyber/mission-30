import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import type { ActivityLog } from "@/types/database";

export default async function AdminLogsPage() {
  await requireRole(["super_admin"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("activity_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  const logs = (data as ActivityLog[] | null) ?? [];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">سجل الأنشطة / Activity Logs</h1>
      <Card>
        <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
          {logs.length === 0 ? (
            <p className="p-6 text-xs text-[var(--text-muted)]">لا توجد سجلات.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs">
                <div>
                  <span className="me-2 rounded bg-[var(--bg-surface-muted)] px-1.5 py-0.5 font-mono text-[10px]">
                    {log.action}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">{log.summary}</span>
                </div>
                <span className="text-[var(--text-muted)]">
                  {new Date(log.created_at).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
