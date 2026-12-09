import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Category } from "@/data/categories";
import { getCategoryIcon } from "@/lib/category-icons";
import { booksCountLabel } from "@/lib/utils";

interface CategoryCardProps {
  category: Category;
  count: number;
  index?: number;
}

/**
 * بطاقة تصنيف فاخرة: تدرّج لوني خاص بكل تصنيف + تعتيم سفلي لقراءة النص،
 * نجوم خافتة، أيقونة مائية كبيرة، هالة ذهبية ولمعة رفيعة عند التحويم.
 * تعمل على الخلفيات الفاتحة والداكنة على حد سواء لأن ألوانها ذاتية.
 */
export default function CategoryCard({ category, count, index = 0 }: CategoryCardProps) {
  const Icon = getCategoryIcon(category.slug);

  return (
    <Link
      href={`/explore/${category.slug}`}
      aria-label={`تصنيف ${category.name} — ${booksCountLabel(count)}`}
      className="group relative isolate flex min-h-48 flex-col justify-between gap-6 overflow-hidden rounded-3xl p-5 shadow-card outline-none ring-1 ring-inset ring-white/15 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-luxe hover:ring-gold/50"
      style={{ backgroundImage: `linear-gradient(155deg, ${category.palette.from}, ${category.palette.to})` }}
    >
      {/* خلفيات زخرفية: تعتيم سفلي، نجوم، وهالة ذهبية عند التحويم */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(10_4_16/0.78)_0%,rgb(10_4_16/0.22)_55%,transparent_100%)]"
      />
      <span
        aria-hidden="true"
        className="stars-pattern absolute inset-0 -z-10 opacity-30 transition-opacity duration-500 group-hover:opacity-50"
      />
      <span
        aria-hidden="true"
        className="absolute -right-10 -top-12 -z-10 size-40 rounded-full bg-gold/20 blur-2xl transition-all duration-700 group-hover:scale-125 group-hover:bg-gold/30"
      />
      {/* أيقونة مائية كبيرة في زاوية البطاقة */}
      <Icon
        aria-hidden="true"
        className="absolute -bottom-5 -left-5 -z-10 size-32 rotate-6 text-white/[0.07] transition-transform duration-700 group-hover:-rotate-3 group-hover:scale-105"
      />
      {/* لمعة رفيعة تعبر البطاقة عند التحويم */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-[-35%] -z-10 w-1/3 -skew-x-12 bg-white/[0.08] opacity-0 transition-all duration-700 ease-out group-hover:left-[115%] group-hover:opacity-100"
      />

      <div className="flex items-start justify-between gap-3">
        <span className="grid size-11 place-items-center rounded-2xl border border-gold/35 bg-white/10 text-gold-light backdrop-blur-sm transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="flex items-center gap-2.5">
          <span className="rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-cream/80 backdrop-blur-sm">
            {booksCountLabel(count)}
          </span>
          <span aria-hidden="true" className="font-display text-2xl font-black text-white/15">
            {String(index + 1).padStart(2, "0")}
          </span>
        </span>
      </div>

      <div>
        <h3 className="font-display text-lg font-extrabold text-cream">{category.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-cream/65">
          {category.shortDescription}
        </p>
        <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold tracking-wide text-gold-light">
          <span aria-hidden="true" className="h-px w-5 bg-gold/60 transition-all duration-300 group-hover:w-9" />
          استكشف الجناح
          <ArrowLeft
            className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
