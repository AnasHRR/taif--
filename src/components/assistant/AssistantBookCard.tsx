"use client";

import Link from "next/link";
import { ArrowLeft, Check, Plus } from "lucide-react";
import type { AssistantBook } from "@/lib/ai/contract";
import { formatPrice } from "@/lib/utils";
import { useLibrary, useLibraryActions } from "@/context/LibraryContext";
import BookCover from "@/components/BookCover";

interface AssistantBookCardProps {
  book: AssistantBook;
  labels: {
    add: string;
    saved: string;
    details: string;
    available: string;
    unavailable: string;
  };
}

/** بطاقة توصية من الكتالوج الموثوق — لا تأتي بياناتها من نص النموذج */
export default function AssistantBookCard({ book, labels }: AssistantBookCardProps) {
  const { getEntry } = useLibrary();
  const { ensureInLibrary } = useLibraryActions();
  const saved = Boolean(getEntry(book.id));

  return (
    <article className="flex gap-3 rounded-xl border border-line bg-surface p-2.5 shadow-card">
      <Link href={book.path} className="block w-12 shrink-0 self-start" aria-label={book.title}>
        <BookCover book={book} size="xs" className="rounded-md" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          href={book.path}
          className="line-clamp-2 font-display text-[12.5px] font-extrabold leading-5 text-heading transition-colors hover:text-accent"
        >
          {book.title}
        </Link>
        <p className="truncate text-[10.5px] text-mist">{book.author}</p>
        <div className="mt-1 flex items-center gap-2 text-[10.5px]">
          <span className="font-display font-black text-heading">{formatPrice(book.price)}</span>
          <span
            className={
              book.available
                ? "inline-flex items-center gap-1 font-bold text-emerald-700"
                : "inline-flex items-center gap-1 font-bold text-rose-600"
            }
          >
            <span
              aria-hidden="true"
              className={
                book.available
                  ? "size-1.5 rounded-full bg-emerald-500"
                  : "size-1.5 rounded-full bg-rose-500"
              }
            />
            {book.available ? labels.available : labels.unavailable}
          </span>
        </div>

        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            disabled={saved}
            onClick={() => ensureInLibrary(book.id, "want")}
            className={
              saved
                ? "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700"
                : "inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-[10px] font-extrabold text-gold-deep transition-colors hover:bg-gold hover:text-primary"
            }
          >
            {saved ? (
              <Check className="size-3" aria-hidden="true" />
            ) : (
              <Plus className="size-3" aria-hidden="true" />
            )}
            {saved ? labels.saved : labels.add}
          </button>

          <Link
            href={book.path}
            className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-1 text-[10px] font-bold text-mist transition-colors hover:text-accent"
          >
            {labels.details}
            <ArrowLeft className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
