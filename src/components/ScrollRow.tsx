"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/lib/utils";

interface ScrollRowProps {
  children: ReactNode;
  label: string;
  /**
   * عنوان القسم — عند تمريره يظهر في صف واحد مع زرّي التنقّل على الشاشات
   * الكبيرة (العنوان في البداية والزرّان في الجهة المقابلة)، وينزل الزرّان
   * تحت العنوان على الجوال.
   */
  header?: ReactNode;
}

/**
 * صف تمرير أفقي بناب (snap) مع زرّي تنقّل — مثالي لقسم «وصل حديثاً».
 * في الاتجاه RTL تكون القيم السالبة في scrollBy حركة «للأمام».
 */
export default function ScrollRow({ children, label, header }: ScrollRowProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (max <= 1) {
        setAtStart(true);
        setAtEnd(true);
        return;
      }
      const offset = Math.abs(track.scrollLeft);
      setAtStart(offset <= 2);
      setAtEnd(offset >= max - 2);
    };

    update();
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(update);
      observer.observe(track);
    }

    return () => {
      track.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      observer?.disconnect();
    };
  }, []);

  const scroll = (direction: "prev" | "next") => {
    const track = trackRef.current;
    if (!track) return;
    const amount = track.clientWidth * 0.8;
    track.scrollBy({ left: direction === "next" ? -amount : amount, behavior: "smooth" });
  };

  const buttonClass =
    "grid size-10 place-items-center rounded-full text-heading transition-all duration-300 outline-none hover:bg-gold hover:text-primary hover:shadow-gold focus-visible:ring-2 focus-visible:ring-gold/60 disabled:cursor-not-allowed disabled:text-mist/50 disabled:hover:bg-transparent disabled:hover:text-mist/50 disabled:hover:shadow-none";

  const controls = (
    <div className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface p-1 shadow-card">
      <button
        type="button"
        onClick={() => scroll("next")}
        disabled={atEnd}
        className={buttonClass}
        aria-label="الكتب التالية"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <span aria-hidden="true" className="h-5 w-px bg-line" />
      <button
        type="button"
        onClick={() => scroll("prev")}
        disabled={atStart}
        className={buttonClass}
        aria-label="الكتب السابقة"
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div>
      {header ? (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div className="min-w-0">{header}</div>
          <div className="shrink-0 self-start sm:self-end">{controls}</div>
        </div>
      ) : (
        <div className="mb-5 flex items-center justify-start">{controls}</div>
      )}

      <div
        ref={trackRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        className={cx(
          "no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth rounded-lg pb-2 outline-none focus-visible:ring-2 focus-visible:ring-gold/50",
          header ? "mt-7 sm:mt-9" : "",
        )}
      >
        {children}
      </div>
    </div>
  );
}
