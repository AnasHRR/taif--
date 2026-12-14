"use client";

import { BookMarked, ChevronDown, Trash2 } from "lucide-react";
import { useLibrary, useLibraryActions } from "@/context/LibraryContext";
import { READING_STATUSES, READING_STATUS_LABELS, type ReadingStatus } from "@/lib/library";
import SaveBookButton from "@/components/library/SaveBookButton";

interface BookLibraryControlsProps {
  bookId: string;
  title: string;
}

/** إجراءات المكتبة الشخصية في صفحة الكتاب: مفضلة + حالة قراءة + إزالة */
export default function BookLibraryControls({ bookId, title }: BookLibraryControlsProps) {
  const { getEntry } = useLibrary();
  const { setStatus, removeFromLibrary } = useLibraryActions();
  const entry = getEntry(bookId);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SaveBookButton bookId={bookId} title={title} variant="full" />

      <div className="relative">
        <BookMarked
          aria-hidden="true"
          className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-gold-deep"
        />
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-mist"
        />
        <label className="sr-only" htmlFor={`reading-status-${bookId}`}>
          حالة القراءة لـ «{title}»
        </label>
        <select
          id={`reading-status-${bookId}`}
          value={entry?.status ?? ""}
          onChange={(event) => {
            const value = event.target.value;
            setStatus(bookId, value ? (value as ReadingStatus) : null);
          }}
          className="appearance-none rounded-full border-2 border-line-strong bg-surface py-3 pe-10 ps-11 text-sm font-bold text-ink shadow-card outline-none transition-colors hover:border-gold focus:border-gold focus:ring-2 focus:ring-gold/40"
        >
          <option value="">أضف إلى قائمة القراءة…</option>
          {READING_STATUSES.map((status) => (
            <option key={status} value={status}>
              {READING_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {entry ? (
        <button
          type="button"
          onClick={() => removeFromLibrary(bookId)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-mist transition-colors hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          إزالة من مكتبتي
        </button>
      ) : null}
    </div>
  );
}
