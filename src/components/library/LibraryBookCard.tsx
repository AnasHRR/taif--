"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CircleOff,
  Trash2,
} from "lucide-react";
import type { CatalogBook } from "@/lib/catalog";
import {
  READING_STATUSES,
  READING_STATUS_LABELS,
  type LibraryEntry,
  type ReadingStatus,
} from "@/lib/library";
import { cx, formatPrice } from "@/lib/utils";
import { useLibraryActions } from "@/context/LibraryContext";
import BookCover from "@/components/BookCover";
import SaveBookButton from "@/components/library/SaveBookButton";

interface LibraryBookCardProps {
  book: CatalogBook;
  entry: LibraryEntry;
}

/** بطاقة كتاب محفوظ: غلاف، بيانات، مفضلة، وحالة قراءة قابلة للتغيير */
export default function LibraryBookCard({ book, entry }: LibraryBookCardProps) {
  const { setStatus, removeFromLibrary } = useLibraryActions();

  return (
    <article className="group relative flex gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/45 hover:shadow-luxe sm:gap-5 sm:p-5">
      <Link
        href={book.path}
        className="block w-20 shrink-0 self-start sm:w-24"
        aria-label={`تفاصيل كتاب ${book.title}`}
      >
        <BookCover
          book={book}
          size="xs"
          className="shadow-card transition-transform duration-500 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-[10.5px] font-extrabold tracking-wide text-accent">
              {book.categoryName}
            </p>
            <h3 className="mt-1 font-display text-[15px] font-extrabold leading-6 text-heading">
              <Link href={book.path} className="line-clamp-2 transition-colors hover:text-accent">
                {book.title}
              </Link>
            </h3>
            <p className="mt-1 truncate text-[11.5px] text-mist">{book.author}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <SaveBookButton bookId={book.id} title={book.title} />
            <button
              type="button"
              onClick={() => removeFromLibrary(book.id)}
              className="grid size-9 place-items-center rounded-full text-mist/70 transition-colors hover:bg-rose-50 hover:text-rose-600"
              aria-label={`إزالة «${book.title}» من مكتبتي`}
              title="إزالة من مكتبتي"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <span className="font-display font-black text-heading">{formatPrice(book.price)}</span>
          {book.oldPrice && book.oldPrice > book.price ? (
            <del className="text-mist/70">{formatPrice(book.oldPrice)}</del>
          ) : null}
          <span
            className={cx(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
              book.available ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600",
            )}
          >
            {book.available ? (
              <CheckCircle2 className="size-3" aria-hidden="true" />
            ) : (
              <CircleOff className="size-3" aria-hidden="true" />
            )}
            {book.available ? "متوفر" : "غير متوفر"}
          </span>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3.5">
          {READING_STATUSES.map((status: ReadingStatus) => {
            const active = entry.status === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatus(book.id, active ? null : status)}
                aria-pressed={active}
                className={cx(
                  "rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition-all duration-300",
                  active
                    ? "border-primary bg-primary text-cream shadow-card"
                    : "border-line-strong bg-page/60 text-ink/65 hover:border-gold hover:text-heading",
                )}
              >
                {READING_STATUS_LABELS[status]}
              </button>
            );
          })}

          <Link
            href={book.path}
            className="ms-auto inline-flex items-center gap-1 text-[11px] font-extrabold text-accent transition-colors hover:text-gold-deep"
          >
            التفاصيل
            <ArrowLeft className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
