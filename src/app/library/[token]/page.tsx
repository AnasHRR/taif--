import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Languages as LanguagesIcon,
  MessageCircle,
  Tag,
} from "lucide-react";
import { books, getRelatedBooks, type Book } from "@/data/books";
import { getCategoryBySlug } from "@/data/categories";
import { storeConfig } from "@/config/store";
import { getBookSchema, getBreadcrumbSchema } from "@/lib/schema";
import { getBookPath, getBookToken } from "@/lib/book-tokens";
import { getBookByLegacyParam, getBookByToken } from "@/lib/book-urls";
import { cx, discountPercent, formatPrice } from "@/lib/utils";
import BookCover from "@/components/BookCover";
import BookGrid from "@/components/BookGrid";
import BookActions from "@/components/BookActions";
import RatingStars from "@/components/RatingStars";
import SectionHeading from "@/components/SectionHeading";
import Reveal from "@/components/Reveal";
import LegacyBookRedirectView from "@/components/LegacyBookRedirect";

interface BookPageProps {
  params: Promise<{ token: string }>;
}

/** لا تُبنى أي صفحة لرمز غير موجود — يظهر 404 مباشرة */
export const dynamicParams = false;

/**
 * نولّد صفحة لكل رمز آمن، وأيضاً لكل slug قديم حتى يعمل تحويل
 * `/library/48-power-of-law` إلى `/library/<token>` دون كسر الروابط.
 */
export function generateStaticParams() {
  const params = new Set<string>();
  for (const book of books) {
    const token = getBookToken(book);
    if (token) params.add(token);
    params.add(book.slug);
  }
  return [...params].map((token) => ({ token }));
}

/**
 * يحلّ الوسيط: رمزاً آمناً، أو رابطاً قديماً يعيد التوجيه إلى الرمز.
 * كل التحقق يحدث على الخادم قبل عرض أي محتوى.
 */
function resolveBookParam(param: string): { book: Book; legacy: boolean } | null {
  const byToken = getBookByToken(param);
  if (byToken) return { book: byToken, legacy: false };

  const byLegacyParam = getBookByLegacyParam(param);
  if (byLegacyParam) return { book: byLegacyParam, legacy: true };

  return null;
}

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const { token } = await params;
  const resolved = resolveBookParam(token);
  if (!resolved) {
    return { title: "الكتاب غير موجود", robots: { index: false, follow: false } };
  }

  const { book, legacy } = resolved;
  const canonical = getBookPath(book);
  const category = getCategoryBySlug(book.category);
  const ogImage = book.image || "/images/banners/hero.webp";

  return {
    title: `${book.title} — ${book.author}`,
    description: book.description,
    alternates: {
      canonical,
    },
    ...(legacy ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: "article",
      title: `${book.title} — ${book.author} | مكتبة طيف`,
      description: book.description,
      url: `${storeConfig.siteUrl}${canonical}`,
      images: [
        {
          url: ogImage,
          width: 1600,
          height: 900,
          alt: `${book.title} — ${book.author}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${book.title} — ${book.author} | مكتبة طيف`,
      description: book.description,
      images: [ogImage],
    },
    keywords: [
      book.title,
      book.author,
      category?.name ?? "",
      "مكتبة طيف",
      "Phantom Library",
      "شراء كتب",
      "كتب عربية",
    ],
  };
}

export default async function BookDetailsPage({ params }: BookPageProps) {
  const { token } = await params;
  const resolved = resolveBookParam(token);
  if (!resolved) notFound();

  const { book } = resolved;
  const canonicalPath = getBookPath(book);

  /* رابط قديم (slug أو معرّف سابق)؟ حوّله إلى الرابط الآمن الجديد */
  if (canonicalPath !== `/library/${token}`) {
    return <LegacyBookRedirectView href={canonicalPath} bookTitle={book.title} />;
  }

  const category = getCategoryBySlug(book.category);
  const discount = discountPercent(book.price, book.oldPrice);
  const related = getRelatedBooks(book);

  const bookSchema = getBookSchema(book);
  const breadcrumbItems = [
    { name: "الرئيسية", url: "/" },
    { name: "جميع الكتب", url: "/books" },
    ...(category ? [{ name: category.name, url: `/categories/${category.slug}` }] : []),
    { name: book.title, url: canonicalPath },
  ];
  const breadcrumbSchema = getBreadcrumbSchema(breadcrumbItems);

  const metaRows = [
    book.pages > 0 ? { icon: BookOpen, label: "عدد الصفحات", value: `${book.pages} صفحة` } : null,
    book.publisher ? { icon: Building2, label: "دار النشر", value: book.publisher } : null,
    book.year > 0 ? { icon: CalendarDays, label: "سنة النشر", value: String(book.year) } : null,
    book.language ? { icon: LanguagesIcon, label: "اللغة", value: book.language } : null,
  ].filter((row): row is { icon: typeof BookOpen; label: string; value: string } => row !== null);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(bookSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* مسار التنقل */}
      <div className="border-b border-primary/8 bg-white/60">
        <nav aria-label="مسار التنقل" className="shell py-4">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-mist">
            <li>
              <Link href="/" className="transition-colors hover:text-secondary">
                الرئيسية
              </Link>
            </li>
            <li className="flex items-center gap-1.5">
              <ChevronLeft className="size-3 text-gold-deep" aria-hidden="true" />
              <Link href="/library" className="transition-colors hover:text-secondary">
                جميع الكتب
              </Link>
            </li>
            {category ? (
              <li className="flex items-center gap-1.5">
                <ChevronLeft className="size-3 text-gold-deep" aria-hidden="true" />
                <Link href={`/explore/${category.slug}`} className="transition-colors hover:text-secondary">
                  {category.name}
                </Link>
              </li>
            ) : null}
            <li className="flex items-center gap-1.5">
              <ChevronLeft className="size-3 text-gold-deep" aria-hidden="true" />
              <span aria-current="page" className="font-bold text-primary">
                {book.title}
              </span>
            </li>
          </ol>
        </nav>
      </div>

      <article className="shell py-12 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[24rem_1fr] lg:gap-16">
          {/* الغلاف */}
          <Reveal className="mx-auto w-full max-w-xs lg:sticky lg:top-28 lg:max-w-none lg:self-start">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-gold/25 via-transparent to-secondary/20 blur-2xl"
              />
              <BookCover book={book} size="lg" className="relative shadow-luxe frame-corners" />
              {book.isNew ? (
                <span className="absolute -top-3 right-4 rounded-full bg-gold px-4 py-1.5 font-display text-xs font-black text-primary shadow-gold">
                  وصل حديثاً
                </span>
              ) : null}
            </div>
          </Reveal>

          {/* التفاصيل */}
          <Reveal delay={130}>
            {category ? (
              <Link
                href={`/explore/${category.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary/8 px-3.5 py-1.5 text-xs font-bold text-secondary transition-colors hover:bg-secondary hover:text-cream"
              >
                <Tag className="size-3.5" aria-hidden="true" />
                {category.name}
              </Link>
            ) : null}

            <h1 className="mt-4 font-display text-3xl font-black leading-snug text-primary sm:text-4xl sm:leading-normal">
              {book.title}
            </h1>
            <p className="mt-2 text-lg text-mist">
              بقلم <span className="font-bold text-ink">{book.author}</span>
            </p>

            <div className="mt-3 flex items-center gap-2.5">
              <RatingStars rating={book.rating} starClassName="size-4" />
              <span className="font-display text-sm font-bold text-gold-deep">{book.rating.toFixed(1)}</span>
              <span className="text-xs text-mist">تقييم قرّاء طيف</span>
            </div>

            {/* السعر والتوفر */}
            <div className="mt-7 flex flex-wrap items-center gap-4 rounded-3xl border border-primary/8 bg-white p-5 shadow-card sm:gap-6">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-black text-gradient-gold" dir="rtl">
                  {formatPrice(book.price)}
                </span>
                {book.oldPrice ? (
                  <del className="text-sm text-mist/80">{formatPrice(book.oldPrice)}</del>
                ) : null}
              </div>

              {discount ? (
                <span className="rounded-full bg-rose-600/10 px-3 py-1.5 text-xs font-extrabold text-rose-600">
                  وفّر {discount}%
                </span>
              ) : null}

              <span
                className={cx(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold",
                  book.available ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600",
                )}
              >
                {book.available ? (
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                ) : (
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                )}
                {book.available ? "متوفر في المخزون" : "غير متوفر حالياً"}
              </span>
            </div>

            {/* الوصف */}
            <p className="mt-7 max-w-2xl text-base leading-9 text-ink/85">{book.description}</p>

            {/* بطاقة المواصفات */}
            <dl className="mt-7 grid max-w-2xl grid-cols-2 gap-3">
              {metaRows.map((row) => (
                <div
                  key={row.label}
                  className="rounded-2xl border border-primary/8 bg-white px-4 py-3.5 shadow-card"
                >
                  <dt className="flex items-center gap-1.5 text-[11px] font-bold text-mist">
                    <row.icon className="size-3.5 text-gold-deep" aria-hidden="true" />
                    {row.label}
                  </dt>
                  <dd className="mt-1 font-display text-sm font-extrabold text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>

            {/* الإجراءات */}
            <div className="mt-8 max-w-2xl">
              <BookActions book={book} />
            </div>

            {/* ملاحظة الطلب */}
            <div className="mt-7 flex max-w-2xl items-start gap-3 rounded-2xl border border-gold/30 bg-gold/10 p-4">
              <MessageCircle className="mt-0.5 size-5 shrink-0 text-gold-deep" aria-hidden="true" />
              <p className="text-xs leading-6 text-ink/75">
                <strong className="font-bold text-primary">الطلب يتم حصرياً عبر واتساب.</strong>{" "}
                أضف الكتاب إلى السلة وأتمم طلبك من صفحة السلة، أو اطلبه مباشرة من هنا — تأكيد التوفر
                وتفاصيل التوصيل والدفع تتم في المحادثة.
              </p>
            </div>
          </Reveal>
        </div>

        {/* كتب مشابهة */}
        {related.length > 0 ? (
          <section aria-label="كتب مشابهة" className="mt-24">
            <Reveal>
              <SectionHeading
                align="start"
                eyebrow="من نفس الرف"
                title="قد يعجبك أيضاً"
              />
            </Reveal>
            <Reveal delay={120} className="mt-10">
              <BookGrid books={related} />
            </Reveal>
          </section>
        ) : null}
      </article>
    </>
  );
}
