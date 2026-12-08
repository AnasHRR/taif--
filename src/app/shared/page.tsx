import type { Metadata } from "next";
import { Suspense } from "react";
import { LockKeyhole } from "lucide-react";
import PageHero from "@/components/PageHero";
import SharedLinkView from "@/components/SharedLinkView";

export const metadata: Metadata = {
  title: "رابط مشفّر",
  description:
    "افتح الروابط المشفّرة التي شاركها معك أصدقاؤك من مكتبة طيف: كتاب مفرد أو سلة كتب، يُفكّ تشفيرها داخل متصفحك.",
  robots: { index: false, follow: false },
};

/** صفحة استقبال روابط المشاركة المشفّرة — يفكّ التشفير عميلاً بلا أي خادم */
export default function SharedPage() {
  return (
    <>
      <PageHero
        title="رابط مشفّر"
        description="وصلت هنا عبر رابط شاركه معك أحد قرّاء طيف. يُفكّ تشفير المحتوى داخل متصفحك وحده — لا يمرّ المفتاح عبر أي خادم."
        eyebrow={
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold text-gold-light">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            تشفير محلي AES-256
          </span>
        }
        crumbs={[{ href: "/", label: "الرئيسية" }, { label: "رابط مشفّر" }]}
      />
      <div className="shell py-14 sm:py-16">
        <Suspense
          fallback={
            <div className="mx-auto max-w-2xl" aria-busy="true">
              <div className="h-14 animate-pulse rounded-full bg-surface shadow-card" />
              <div className="mt-5 h-64 animate-pulse rounded-3xl bg-surface shadow-card" />
            </div>
          }
        >
          <SharedLinkView />
        </Suspense>
      </div>
    </>
  );
}
