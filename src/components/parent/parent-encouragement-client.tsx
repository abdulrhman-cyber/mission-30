"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HeartHandshake, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useApp } from "@/components/providers/app-providers";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { EncouragementMessage } from "@/types/database";

export function ParentEncouragementClient({
  parentId,
  linkedStudentId,
  linkedStudentName,
  initialMessages,
}: {
  parentId: string;
  linkedStudentId: string | null;
  linkedStudentName: string | null;
  initialMessages: EncouragementMessage[];
}) {
  const router = useRouter();
  const { locale, dict, toast } = useApp();
  const [messages, setMessages] = useState<EncouragementMessage[]>(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkedStudentId || !text.trim()) return;
    setSending(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("encouragement_messages")
        .insert({
          parent_id: parentId,
          student_id: linkedStudentId,
          message: text.trim(),
        })
        .select("*")
        .single();
      if (error) throw error;
      setMessages((curr) => [data as EncouragementMessage, ...curr]);
      setText("");
      toast(locale === "ar" ? "تم إرسال رسالة التشجيع للطالب!" : "Encouragement sent!", "success");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Failed to send";
      toast(msg, "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{dict.nav.encouragement}</h1>
        {linkedStudentName && (
          <p className="text-xs text-[var(--text-muted)]">
            {locale === "ar" ? `إلى: ${linkedStudentName}` : `To: ${linkedStudentName}`}
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <HeartHandshake className="h-4 w-4 text-rose-500" />
            {dict.parent.sendEncouragement}
          </h2>
        </CardHeader>
        <CardContent>
          {!linkedStudentId ? (
            <p className="text-xs text-[var(--text-muted)]">
              {locale === "ar"
                ? "اربط حسابك بحساب طالب ووافق الطالب على الطلب أولاً لتتمكن من إرسال رسائل التشجيع."
                : "Connect and get approved by a student first to send encouragement messages."}
            </p>
          ) : (
            <form onSubmit={handleSend} className="space-y-3">
              <textarea
                rows={4}
                required
                maxLength={500}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={dict.parent.encouragementPlaceholder}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3 text-sm outline-none focus:ring-2 focus:ring-[#FFC83D]"
              />
              <div className="flex justify-end">
                <Button type="submit" variant="gold" loading={sending}>
                  <Send className="h-4 w-4" />
                  {dict.parent.sendEncouragement}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {locale === "ar" ? "سجل الرسائل المرسلة" : "Sent Messages"}
          </h2>
        </CardHeader>
        <CardContent className="space-y-3">
          {messages.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              {locale === "ar" ? "لم يتم إرسال رسائل تشجيعية بعد." : "No encouragement messages sent yet."}
            </p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)]/60 p-4">
                <p className="text-sm text-[var(--text-primary)]">{m.message}</p>
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {formatRelativeTime(m.created_at, locale)}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
