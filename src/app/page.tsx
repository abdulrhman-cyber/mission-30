import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Layers, ShieldCheck, Sparkles, Users } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { SUBJECT_COLORS } from "@/lib/constants";
import { getSessionProfile } from "@/lib/auth";
import { ROLE_HOME_ROUTE } from "@/lib/constants";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const session = await getSessionProfile();
  if (session.profile && session.profile.status === "active") {
    redirect(ROLE_HOME_ROUTE[session.profile.role]);
  }

  const subjects = Object.entries(SUBJECT_COLORS).slice(0, 4);

  return (
    <div className="min-h-screen bg-[var(--bg-page)]">
      {/* Header */}
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandLogo size="md" showSubtitle />
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#14213D] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E3159] dark:bg-[#FFC83D] dark:text-[#14213D]"
          >
            تسجيل الدخول
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#FFC83D]/40 bg-[#FFC83D]/15 px-3.5 py-1.5 text-xs font-semibold text-[#14213D] dark:text-[#FFC83D]">
              <Sparkles className="h-3.5 w-3.5" />
              <span dir="ltr">30 Days. Every Task. One Mission.</span>
            </div>

            <h1 className="font-display my-2 text-4xl font-extrabold leading-[1.5] tracking-tight text-[var(--text-primary)] sm:text-5xl sm:leading-[1.5]">
              حوّل جدول المراجعة الشامل إلى{" "}
              <span className="text-[#D99B00] dark:text-[#FFC83D]">منصة إنجاز يومية</span>{" "}
              مرنة ومستقلة
            </h1>

            <p className="mt-7 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              منصة <strong className="text-[var(--text-primary)]">MISSION 30</strong> مصممة لثلاثة أدوار متكاملة:
              الطالب يتحكم في نسخته المستقلة من الـ 32 مهمة مع سحب وإفلات وترحيل ذكي للأيام،
              ولي الأمر يتابع التقدم والتقارير في الوقت الحقيقي، والإدارة تدير الخطط الأصلية والمستخدمين بأمان كامل.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#14213D] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E3159] dark:bg-[#FFC83D] dark:text-[#14213D]"
              >
                <span>ابدأ رحلتك الآن عبر Google</span>
                <ArrowLeft className="h-4 w-4 rtl:block ltr:hidden" />
                <ArrowRight className="h-4 w-4 hidden ltr:block" />
              </Link>
              <a
                href="#architecture"
                className="inline-flex h-12 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-muted)]"
              >
                استكشف المميزات
              </a>
            </div>

            {/* Subject Color Legend */}
            <div className="mt-10 flex flex-wrap items-center gap-2.5">
              {subjects.map(([key, item]) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.fg }} />
                  {item.labelAr}
                </span>
              ))}
            </div>
          </div>

          {/* Preview Mission Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[0_12px_40px_rgba(20,33,61,0.08)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-muted)]">المهمة الحالية</p>
                  <p className="font-display mt-0.5 text-2xl font-extrabold text-[var(--text-primary)]">
                    DAY 01 <span className="text-base font-medium text-[var(--text-muted)]">/ 32</span>
                  </p>
                </div>
                <span className="rounded-full bg-[#22A06B]/15 px-3 py-1 text-xs font-bold text-[#22A06B]">
                  خطة مستقلة
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#22A06B]" />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-[#EA580C]/15 px-2 py-0.5 text-[10px] font-bold text-[#EA580C]">
                      التاريخ
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)] line-through opacity-75">
                      بناء الدولة المصرية واستمرارها عبر التاريخ
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-[var(--border-subtle)]" />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-[#2563EB]/15 px-2 py-0.5 text-[10px] font-bold text-[#2563EB]">
                      اللغة الإنجليزية
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      Unit 1 – Lessons 1+2
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[#FFC83D]/40 bg-[#FFC83D]/10 p-3.5">
                  <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-[#D99B00]" />
                  <div className="min-w-0 flex-1">
                    <span className="inline-block rounded-full bg-[#7C3AED]/15 px-2 py-0.5 text-[10px] font-bold text-[#7C3AED]">
                      البرمجة والذكاء الاصطناعي
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                      تطور تكنولوجيا المعلومات والتحول الاجتماعي
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                <div className="h-full w-[38%] rounded-full bg-[#FFC83D]" />
              </div>
              <div className="mt-2 flex justify-between text-xs text-[var(--text-muted)]">
                <span>ترحيل ذكي متاح للأيام</span>
                <span className="font-semibold text-[var(--text-primary)]">38%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture Highlights */}
      <section id="architecture" className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#14213D] text-[#FFC83D]">
                <Layers className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">محرر خطة ديناميكي + ترحيل ذكي</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                سحب وإفلات بين الأيام باستخدام dnd-kit، تقسيم ودمج المهام، وحفظ تلقائي مع نظام ترحيل ذكي عبر معاملة PostgreSQL قابلة للتراجع.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#22A06B] text-white">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">ربط آمن بين الطالب وولي الأمر</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                أكواد دعوة مشفرة للاستخدام مرة واحدة مع موافقة الطالب الصريحة، ولوحة متابعة مستقلة للقراءة فقط مع تقارير أسبوعية ورسائل تشجيع.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFC83D] text-[#14213D]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">أمان RLS وإدارة كاملة للخطط</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                سياسات Row Level Security على كل جدول في Supabase تضمن عزل بيانات كل طالب، وحماية الخطط الأصلية للإدارة العليا فقط.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border-subtle)] py-8 text-center text-xs text-[var(--text-muted)]">
        MISSION 30 — 30 Days. Every Task. One Mission.
      </footer>
    </div>
  );
}
