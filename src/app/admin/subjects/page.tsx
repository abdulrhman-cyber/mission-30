import { requireRole } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import type { Subject } from "@/types/database";

export default async function AdminSubjectsPage() {
  await requireRole(["super_admin"]);
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data } = await supabase.from("subjects").select("*").order("sort_order", { ascending: true });
  const subjects = (data as Subject[] | null) ?? [];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">المواد الدراسية / Subjects</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map((subject) => (
          <Card key={subject.id}>
            <CardContent className="flex items-center gap-4 p-5">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                style={{ backgroundColor: subject.color_hex }}
              >
                <span className="h-3 w-3 rounded-full bg-white" />
              </div>
              <div>
                <p className="font-bold text-[var(--text-primary)]">{subject.name_ar}</p>
                <p className="text-xs text-[var(--text-muted)]">{subject.name_en}</p>
                <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">{subject.color_hex}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
