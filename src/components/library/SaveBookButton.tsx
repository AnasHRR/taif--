"use client";

import { Heart } from "lucide-react";
import { useLibrary, useLibraryActions } from "@/context/LibraryContext";
import { cx } from "@/lib/utils";

interface SaveBookButtonProps {
  bookId: string;
  title: string;
  variant?: "icon" | "full";
  tone?: "light" | "dark" | "overlay";
  className?: string;
}

/** زر المفضلة — يعمل من بطاقات الكتب وصفحة التفاصيل وأي مكان آخر */
export default function SaveBookButton({
  bookId,
  title,
  variant = "icon",
  tone = "light",
  className,
}: SaveBookButtonProps) {
  const { isFavorite } = useLibrary();
  const { toggleFavorite } = useLibraryActions();
  const favorite = isFavorite(bookId);

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={() => toggleFavorite(bookId)}
        aria-pressed={favorite}
        className={cx(
          "inline-flex items-center justify-center gap-2.5 rounded-full border-2 px-6 py-3 text-sm font-extrabold transition-all duration-300 hover:-translate-y-0.5",
          favorite
            ? "border-gold bg-gold text-primary shadow-gold hover:bg-gold-light"
            : "border-gold/50 bg-gold/10 text-gold-deep hover:border-gold hover:bg-gold hover:text-primary",
          className,
        )}
      >
        <Heart className={cx("size-4.5", favorite && "fill-current")} aria-hidden="true" />
        {favorite ? "في المفضلة" : "أضف إلى المفضلة"}
        <span className="sr-only">{title}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleFavorite(bookId)}
      aria-pressed={favorite}
      aria-label={favorite ? `إزالة «${title}» من المفضلة` : `إضافة «${title}» إلى المفضلة`}
      title={favorite ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
      className={cx(
        "grid size-9 place-items-center rounded-full shadow-card transition-all duration-300 hover:scale-110 active:scale-95",
        tone === "overlay"
          ? favorite
            ? "bg-gold text-primary"
            : "bg-cream/90 text-primary backdrop-blur-sm hover:bg-cream"
          : tone === "dark"
            ? favorite
              ? "bg-gold text-primary"
              : "bg-white/10 text-cream hover:bg-gold hover:text-primary"
            : favorite
              ? "bg-gold text-primary"
              : "bg-surface text-accent ring-1 ring-line hover:bg-gold hover:text-primary",
        className,
      )}
    >
      <Heart
        className={cx("size-4 transition-transform duration-300", favorite && "scale-110 fill-current")}
        aria-hidden="true"
      />
    </button>
  );
}
