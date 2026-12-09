import { Star } from "lucide-react";
import { cx } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  className?: string;
  starClassName?: string;
}

const STAR_COUNT = 5;

/**
 * خمس نجوم تعكس التقييم بدقّة: تُملأ النجمة الأخيرة جزئياً بحسب النسبة
 * (مثلاً 4.3 = أربع نجوم كاملة و30% من الخامسة).
 */
export default function RatingStars({ rating, className, starClassName = "size-3.5" }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(STAR_COUNT, rating));
  const percent = (clamped / STAR_COUNT) * 100;

  return (
    <span
      dir="ltr"
      role="img"
      aria-label={`التقييم ${clamped.toFixed(1)} من ${STAR_COUNT}`}
      className={cx("relative inline-flex shrink-0", className)}
    >
      {/* النجوم الفارغة (الإطار) */}
      <span aria-hidden="true" className="flex items-center gap-0.5">
        {Array.from({ length: STAR_COUNT }, (_, index) => (
          <Star
            key={index}
            className={cx(starClassName, "fill-transparent text-gold/25")}
            strokeWidth={1.8}
          />
        ))}
      </span>

      {/* طبقة التعبئة مقصوصة على نسبة التقييم */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 overflow-hidden"
        style={{ width: `${percent}%` }}
      >
        <span className="flex w-max items-center gap-0.5">
          {Array.from({ length: STAR_COUNT }, (_, index) => (
            <Star key={index} className={cx(starClassName, "fill-gold text-gold")} strokeWidth={1.8} />
          ))}
        </span>
      </span>
    </span>
  );
}
