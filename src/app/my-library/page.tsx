import type { Metadata } from "next";
import { Suspense } from "react";
import { BookMarked, ShieldCheck } from "lucide-react";
import { catalog } from "@/lib/catalog";
import PageHero from "@/components/PageHero";
import MyLibraryView from "@/components/library/MyLibraryView";
import LibrarySkeleton from "@/components/library/LibrarySkeleton";

export const metadata: Metadata = {
  title: "مكتبتي",
  description:
    "مكتبتك الشخصية في مكتبة طيف: المفضلة، أريد أن أقرأ، أقرأ الآن، والكتب التي أنهيتها — محفوظة في متصفحك.",
  alternates: {
    canonical: "/my-library",
  },
  robots: {
    index: false,
    follow: true,
  },
};

/** صفحة المكتبة الشخصية — بيانات الكتالوج من الخادم، والحفظ محلي في المتصفح */
export default function MyLibraryPage() {
  return (
    <>
      <PageHero
        title="مكتبتي"
        description="رفّك الخاص بين رفوف طيف: احفظ ما تحب، رتّب قراءاتك القادمة، وتابع ما تقرأه الآن — كل ذلك دون تسجيل."
        eyebrow={
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold text-gold-light">
            <BookMarked className="size-3.5" aria-hidden="true" />
            مكتبتك الشخصية
          </span>
        }
        crumbs={[{ href: "/", label: "الرئيسية" }, { label: "مكتبتي" }]}
      />

      <div className="shell py-12 sm:py-16">
        <Suspense fallback={<LibrarySkeleton />}>
          <MyLibraryView catalog={catalog} />
        </Suspense>

        <p className="mt-8 flex items-start justify-center gap-2 text-center text-[11px] leading-6 text-mist">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
          لا نطلب حساباً ولا نحفظ أي بيانات على الخادم — مكتبتك تبقى في هذا المتصفح.
        </p>
      </div>
    </>
  );
}
