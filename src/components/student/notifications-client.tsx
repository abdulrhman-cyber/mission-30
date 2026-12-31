"use client";

import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { AppNotification } from "@/types/database";

export function NotificationsClient({
  userId,
  initialNotifications,
}: {
  userId: string;
  initialNotifications: AppNotification[];
}) {
  const { locale, dict, toast } = useApp();
  const [items, setItems] = useState<AppNotification[]>(initialNotifications);
  const [loading, setLoading] = useState(false);

  const unreadCount = items.filter((n) => !n.read_at).length;

  const markAllRead = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: now })
        .eq("user_id", userId)
        .is("read_at", null);
      if (error) throw error;
      setItems((curr) => curr.map((n) => ({ ...n, read_at: n.read_at ?? now })));
      toast(locale === "ar" ? "تم تعليم الكل كمقروء" : "All marked as read", "success");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.notifications}</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {unreadCount} {locale === "ar" ? "إشعارات غير مقروءة" : "unread"}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" loading={loading} onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            {locale === "ar" ? "تعليم الكل كمقروء" : "Mark all read"}
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={locale === "ar" ? "لا توجد إشعارات" : "No notifications"}
          description={locale === "ar" ? "ستظهر هنا طلبات الربط ورسائل التشجيع والتنبيهات المهمة." : "Parent requests, encouragement messages, and updates will appear here."}
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card key={item.id} className={cn(!item.read_at && "border-[#FFC83D]/60 bg-[#FFC83D]/5")}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{item.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{item.body}</p>
                </div>
                <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                  {formatRelativeTime(item.created_at, locale)}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
