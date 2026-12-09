import type { Metadata } from "next";
import Link from "next/link";
import nextDynamic from "next/dynamic";
import { ArrowLeft, BadgePercent, Sparkles } from "lucide-react";
import {
  getCategoryCounts,
  getFeaturedBooks,
  getNewBooks,
  getOfferBooks,
} from "@/data/books";
import { categories } from "@/data/categories";
import { storeConfig } from "@/config/store";
import Hero from "@/components/Hero";
import SectionHeading from "@/components/SectionHeading";
import CategoryCard from "@/components/CategoryCard";
import BookGrid from "@/components/BookGrid";
import BookCard from "@/components/BookCard";
import Reveal from "@/components/Reveal";
import Stars from "@/components/Stars";

/**
 * Below-the-fold sections are code-split so the hero + first paint
 * do not download their JS up front on mobile (TBT / LCP). SSR output
 * is preserved — this only defers hydration, not rendering.
 */
const QuoteMarquee = nextDynamic(() => import("@/components/QuoteMarquee"));
const ScrollRow = nextDynamic(() => import("@/components/ScrollRow"));
const WhyChooseUs = nextDynamic(() => import("@/components/WhyChooseUs"));
const CTABanner = nextDynamic(() => import("@/components/CTABanner"));

export const metadata: Metadata = {
  title: {
    absolute: "مكتبة طيف | عالم الكتب والقراءة",
  },
  description:
    "اكتشف مكتبة طيف وتصفح مجموعة متنوعة من الكتب والروايات والمراجع في مختلف المجالات.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "مكتبة طيف | عالم الكتب والقراءة",
    description:
      "اكتشف مكتبة طيف وتصفح مجموعة متنوعة من الكتب والروايات والمراجع في مختلف المجالات.",
    url: storeConfig.siteUrl,
    images: [
      {
        url: "/images/banners/hero.webp",
        width: 1600,
        height: 900,
        alt: "مكتبة طيف | عالم الكتب والقراءة — Phantom Library",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "مكتبة طيف | عالم الكتب والقراءة",
    description:
      "اكتشف مكتبة طيف وتصفح مجموعة متنوعة من الكتب والروايات والمراجع في مختلف المجالات.",
    images: ["/images/banners/hero.webp"],
  },
};

export default function HomePage() {
  const counts = getCategoryCounts();
  const featured = getFeaturedBooks(8);
  const newArrivals = getNewBooks();
  const offers = getOfferBooks(8);

  return (
    <>
      <Hero />
      <QuoteMarquee />

      {/* ─── التصنيفات ─────────────────────────────────────────── */}
      <section
        id="categories"
        className="below-fold relative isolate scroll-mt-24 overflow-hidden bg-primary-deep py-20 text-cream sm:py-24"
        aria-label="تصنيفات الكتب"
      >
        {/* خلفية الأجنحة: تدرّج بنفسجي ليلي، هالات ذهبية، نجوم وشبكة رفيعة */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(125%_130%_at_15%_0%,#3d1d52_0%,#24102f_45%,#170a20_100%)]" />
          <div className="stars-pattern absolute inset-0 opacity-40" />
          <div className="absolute -top-24 right-[6%] size-72 rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute -bottom-32 left-[4%] size-80 rounded-full bg-secondary/30 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:72px_72px]" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-gold/50 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-l from-transparent via-gold/50 to-transparent" />
        </div>

        <div className="shell">
          <Reveal>
            <SectionHeading
              tone="dark"
              eyebrow="أجنحة المكتبة"
              title="تصفّح حسب شغفك"
              description="ثمانية أجنحة تحت سقف واحد — لكل قارئ ركنه المفضل في مكتبة طيف."
            />
          </Reveal>
          <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category, index) => (
              <Reveal key={category.slug} delay={(index % 4) * 90}>
                <CategoryCard category={category} count={counts[category.slug] ?? 0} index={index} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ─── كتب مختارة ────────────────────────────────────────── */}
      <section className="below-fold bg-sand/60 py-20 sm:py-24" aria-label="كتب مختارة">
        <div className="shell">
          <Reveal>
            <SectionHeading
              eyebrow="اختيارات المكتبة"
              title="كتب مختارة بعناية لك"
              description="ثمانية إصدارات وضعناها في واجهة المكتبة لأنها تستحق أن تكون أول ما تقع عليه عيناك."
            />
          </Reveal>
          <Reveal delay={120} className="mt-14">
            <BookGrid books={featured} />
          </Reveal>
          <Reveal delay={200}>
            <div className="mt-14 text-center">
              <Link
                href="/library"
                className="group inline-flex items-center gap-2.5 rounded-full border-2 border-line-strong bg-surface px-8 py-3.5 text-sm font-extrabold text-heading shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-primary hover:text-cream"
              >
                تصفح جميع الكتب
                <ArrowLeft className="size-4.5 transition-transform duration-300 group-hover:-translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ─── وصل حديثاً ────────────────────────────────────────── */}
      <section className="below-fold py-20 sm:py-24" aria-label="وصل حديثاً">
        <div className="shell">
          <Reveal>
            <SectionHeading
              align="start"
              eyebrow="رف الوافدين الجدد"
              title="وصل حديثاً إلى طيف"
              description="أحدث الإصدارات التي انضمت إلى رفوفنا هذا الموسم."
            />
          </Reveal>
          <Reveal delay={140} className="mt-10">
            <ScrollRow label="الكتب التي وصلت حديثاً">
              {newArrivals.map((book) => (
                <div key={book.id} className="w-44 shrink-0 snap-start sm:w-56">
                  <BookCard book={book} />
                </div>
              ))}
            </ScrollRow>
          </Reveal>
        </div>
      </section>

      {/* ─── العروض الخاصة ─────────────────────────────────────── */}
      <section className="below-fold stars-pattern relative overflow-hidden bg-primary-deep py-20 sm:py-24" aria-label="العروض الخاصة">
        <Stars count={24} />
        <div aria-hidden="true" className="absolute -left-24 top-0 size-96 rounded-full bg-secondary/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -right-24 bottom-0 size-96 rounded-full bg-gold/10 blur-3xl" />

        <div className="shell relative">
          <Reveal>
            <div className="flex flex-col items-center gap-6 text-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 font-display text-xs font-black text-primary shadow-gold">
                <BadgePercent className="size-4" aria-hidden="true" />
                تخفيضات حتى 25%
              </span>
              <SectionHeading
                tone="dark"
                title="عروض تليق بعشّاق الكتب"
                description="أسعار مخفّضة على مجموعة من أجمل الإصدارات — اقتنِ كلاسيكياتك المفضلة قبل نفاد الكمية."
              />
            </div>
          </Reveal>
          <Reveal delay={140} className="mt-14">
            <BookGrid books={offers} theme="dark" />
          </Reveal>
          <Reveal delay={220}>
            <div className="mt-14 text-center">
              <Link
                href="/special-offers"
                className="group inline-flex items-center gap-2.5 rounded-full border border-gold/50 bg-gold/10 px-8 py-3.5 text-sm font-extrabold text-gold-light backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-gold hover:text-primary hover:shadow-gold"
              >
                <Sparkles className="size-4.5" aria-hidden="true" />
                شاهد كل العروض
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <WhyChooseUs />
      <CTABanner />
    </>
  );
}
