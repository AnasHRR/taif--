import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Book } from "@/data/books";
import { getCategoryBySlug } from "@/data/categories";
import { cx, discountPercent, formatPrice } from "@/lib/utils";
import { getBookPath } from "@/lib/book-tokens";
import { toCartBook } from "@/lib/cart";
import BookCover from "@/components/BookCover";
import AddToCartButton from "@/components/AddToCartButton";
import SaveBookButton from "@/components/library/SaveBookButton";
import RatingStars from "@/components/RatingStars";

interface BookCardProps {
  book: Book;
  /** dark لوضع البطاقة فوق خلفية بنفسجية داكنة */
  theme?: "light" | "dark";
  className?: string;
}

export default function BookCard({ book, theme = "light", className }: BookCardProps) {
  const category = getCategoryBySlug(book.category);
  const discount = discountPercent(book.price, book.oldPrice);
  const dark = theme === "dark";
  const bookPath = getBookPath(book);
  // لقطات مصغّرة لمكوّنات العميل (الغلاف والزر): تُقلّل ما يُسلسَل إلى
  // المتصفح داخل حِمل RSC بدل إرسال الوصف والصفحات والناشر والتقييم.
  const cartBook = { ...toCartBook(book), available: book.available };
  const coverBook = {
    id: book.id,
    title: book.title,
    author: book.author,
    category: book.category,
    image: book.image,
  };

  return (
    <article
      className={cx(
        "group relative flex flex-col overflow-hidden rounded-2xl border shadow-card",
        "transition-all duration-500 ease-out hover:-translate-y-1.5 hover:shadow-luxe",
        dark
          ? "border-white/10 bg-white/[0.055] hover:border-gold/45 hover:bg-white/[0.08]"
          : "border-line bg-surface hover:border-gold/45",
        className,
      )}
    >
      {/* خيط ذهبي ينساب أعلى البطاقة عند التحويم */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-[2px] origin-right scale-x-0 bg-gradient-to-l from-gold-light via-gold to-gold-deep transition-transform duration-500 ease-out group-hover:scale-x-100"
      />

      {/* حفظ سريع في المكتبة — يظهر عند التحويم، ودائماً على اللمس */}
      <SaveBookButton
        bookId={book.id}
        title={book.title}
        tone="overlay"
        className="absolute start-2 top-1/2 z-30 -translate-y-1/2 opacity-0 transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-100"
      />

      <Link href={bookPath} className="relative block p-2 outline-none" aria-label={`تفاصيل كتاب ${book.title}`}>
        <div className="relative overflow-hidden rounded-xl">
          <BookCover
            book={coverBook}
            size="sm"
            className={cx(
              "shadow-card transition-transform duration-700 ease-out group-hover:scale-[1.03]",
              !book.available && "opacity-75 saturate-[.65]",
            )}
          />

          {/* لمعة تمرّ على الغلاف */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-[160%] skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:translate-x-[380%] group-hover:opacity-100"
          />

          {/* الشارات */}
          <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex items-start justify-between gap-2">
            <div className="flex flex-col items-start gap-1.5">
              {book.isNew ? (
                <span className="rounded-full bg-gold px-2 py-0.5 text-[9.5px] font-black text-primary shadow-gold">
                  جديد
                </span>
              ) : null}
              {!book.available ? (
                <span className="rounded-full bg-primary-deep/85 px-2 py-0.5 text-[9.5px] font-bold text-cream backdrop-blur-sm">
                  غير متوفر
                </span>
              ) : null}
            </div>
            {discount ? (
              <span className="rounded-full bg-rose-600/95 px-2 py-0.5 text-[9.5px] font-black text-white shadow-card">
                خصم {discount}%
              </span>
            ) : null}
          </div>

          {/* دعوة التصفّح عند التحويم */}
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-primary-deep/85 via-primary-deep/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          >
            <span className="mb-3 inline-flex translate-y-2 items-center gap-1 rounded-full bg-cream/95 px-3 py-1.5 text-[10.5px] font-extrabold text-primary shadow-card transition-transform duration-500 group-hover:translate-y-0">
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              تصفّح الكتاب
            </span>
          </span>
        </div>
      </Link>

      <div className={cx("flex flex-1 flex-col px-3.5 pb-3.5 pt-3", dark ? "text-cream" : "text-ink")}>
        {category ? (
          <Link
            href={`/explore/${category.slug}`}
            className={cx(
              "inline-flex min-w-0 items-center gap-1.5 text-[10.5px] font-extrabold tracking-wide transition-colors",
              dark ? "text-gold-light/85 hover:text-gold-light" : "text-accent hover:text-gold-deep",
            )}
          >
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-gold" />
            <span className="truncate">{category.name}</span>
          </Link>
        ) : null}

        <h3 className="mt-2 min-h-12 font-display text-[15px] font-extrabold leading-6">
          <Link
            href={bookPath}
            className={cx("line-clamp-2 transition-colors", dark ? "group-hover:text-gold-light" : "group-hover:text-accent")}
          >
            {book.title}
          </Link>
        </h3>

        <p className={cx("mt-1 line-clamp-1 text-[11.5px]", dark ? "text-cream/50" : "text-mist")}>{book.author}</p>

        <div className="mt-1.5 flex items-center gap-1.5">
          <RatingStars rating={book.rating} starClassName="size-3" />
          <span
            className={cx(
              "font-display text-[11px] font-extrabold leading-none",
              dark ? "text-gold-light/85" : "text-ink/60",
            )}
          >
            {book.rating.toFixed(1)}
          </span>
        </div>

        <div
          className={cx(
            "mt-3 flex items-end justify-between gap-2 border-t pt-3",
            dark ? "border-cream/15" : "border-line",
          )}
        >
          <div className="flex min-w-0 flex-col">
            {book.oldPrice ? (
              <del className={cx("text-[10.5px] font-semibold line-through", dark ? "text-cream/40" : "text-mist/70")}>
                {formatPrice(book.oldPrice)}
              </del>
            ) : null}
            <span
              className={cx(
                "whitespace-nowrap font-display text-base font-black leading-tight",
                dark ? "text-gold-light" : "text-heading",
              )}
            >
              {formatPrice(book.price)}
            </span>
          </div>
          <AddToCartButton book={cartBook} variant="icon" tone={dark ? "gold" : "solid"} />
        </div>
      </div>
    </article>
  );
}
