"use client";

import { useMemo, useState } from "react";
import { Search, ShieldBan, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/modal";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import type { AccountStatus, Profile } from "@/types/database";

export function AdminUsersClient({
  title,
  initialUsers,
}: {
  title: string;
  initialUsers: Profile[];
}) {
  const { locale, dict, toast } = useApp();
  const [users, setUsers] = useState<Profile[]>(initialUsers);
  const [query, setQuery] = useState("");
  const [targetUser, setTargetUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [users, query]);

  const handleToggleStatus = async () => {
    if (!targetUser) return;
    const nextStatus: AccountStatus = targetUser.status === "active" ? "suspended" : "active";
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ status: nextStatus })
        .eq("id", targetUser.id);
      if (error) throw error;
      setUsers((curr) =>
        curr.map((u) => (u.id === targetUser.id ? { ...u, status: nextStatus } : u))
      );
      toast(dict.saved, "success");
      setTargetUser(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[var(--text-primary)]">{title}</h1>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          placeholder={dict.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] ps-9 pe-3 text-sm"
        />
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 text-xs text-[var(--text-muted)]">
              <tr>
                <th className="px-5 py-3 text-start font-semibold">{locale === "ar" ? "الاسم" : "Name"}</th>
                <th className="px-5 py-3 text-start font-semibold">{locale === "ar" ? "البريد" : "Email"}</th>
                <th className="px-5 py-3 text-start font-semibold">{locale === "ar" ? "الحالة" : "Status"}</th>
                <th className="px-5 py-3 text-end font-semibold">{locale === "ar" ? "إجراء" : "Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                    {locale === "ar" ? "لا توجد نتائج." : "No accounts found."}
                  </td>
                </tr>
              ) : (
                filtered.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-3.5 font-semibold text-[var(--text-primary)]">{user.full_name}</td>
                    <td className="px-5 py-3.5 text-xs text-[var(--text-secondary)]">{user.email}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          user.status === "active"
                            ? "bg-[#22A06B]/15 text-[#22A06B]"
                            : "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-end">
                      <Button
                        variant={user.status === "active" ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => setTargetUser(user)}
                      >
                        {user.status === "active" ? (
                          <>
                            <ShieldBan className="h-3.5 w-3.5" />
                            {dict.admin.suspend}
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {dict.admin.restore}
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(targetUser)}
        onClose={() => setTargetUser(null)}
        onConfirm={handleToggleStatus}
        title={targetUser?.status === "active" ? dict.admin.suspend : dict.admin.restore}
        body={targetUser ? `${targetUser.full_name} (${targetUser.email})` : ""}
        confirmLabel={dict.confirm}
        cancelLabel={dict.cancel}
        variant={targetUser?.status === "active" ? "danger" : "primary"}
        loading={loading}
      />
    </div>
  );
}
