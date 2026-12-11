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
 * بطاقة تصنيف على خلفية فاتحة: سطح أبيض نظيف، مع لمسة من ألوان التصنيف
 * في مربّع الأيقونة وتوهّج خفيف في الزاوية، وأيقونة مائية في الخلفية.
 * تتحوّل بسلاسة في الوضع الداكن لأنها تعتمد على الرموز الدلالية (surface/line/heading).
 */
export default function CategoryCard({ category, count, index = 0 }: CategoryCardProps) {
  const Icon = getCategoryIcon(category.slug);
  const { from, to } = category.palette;

  return (
    <Link
      href={`/explore/${category.slug}`}
      aria-label={`تصنيف ${category.name} — ${booksCountLabel(count)}`}
      className="group relative isolate flex min-h-48 flex-col justify-between gap-6 overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-card outline-none transition-all duration-500 hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-luxe"
    >
      {/* تدرّج خفيف جداً بألوان التصنيف — يمنح البطاقة شخصيتها دون كسر بياض القسم */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-[0.07] transition-opacity duration-500 group-hover:opacity-[0.12] dark:opacity-25 dark:group-hover:opacity-40"
        style={{ backgroundImage: `linear-gradient(155deg, ${from}, ${to})` }}
      />
      {/* هالة لونية ناعمة في الزاوية العلوية */}
      <span
        aria-hidden="true"
        className="absolute -right-12 -top-14 -z-10 size-40 rounded-full opacity-[0.18] blur-2xl transition-transform duration-700 group-hover:scale-125"
        style={{ backgroundColor: to }}
      />
      {/* أيقونة مائية كبيرة في زاوية البطاقة */}
      <Icon
        aria-hidden="true"
        className="absolute -bottom-6 -left-6 -z-10 size-32 rotate-6 opacity-[0.08] transition-transform duration-700 group-hover:-rotate-3 group-hover:scale-105 dark:opacity-[0.14]"
        style={{ color: from }}
      />
      {/* لمعة رفيعة تعبر البطاقة عند التحويم */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-[-35%] -z-10 w-1/3 -skew-x-12 bg-gradient-to-l from-transparent via-white/70 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[115%] group-hover:opacity-100"
      />

      <div className="flex items-start justify-between gap-3">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-card ring-1 ring-inset ring-white/25 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110"
          style={{ backgroundImage: `linear-gradient(150deg, ${from}, ${to})` }}
        >
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <span className="flex items-center gap-2.5">
          <span className="rounded-full border border-line bg-sand/70 px-2.5 py-1 text-[10px] font-bold text-mist">
            {booksCountLabel(count)}
          </span>
          <span
            aria-hidden="true"
            className="font-display text-2xl font-black text-heading/10 transition-colors duration-500 group-hover:text-gold/40"
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        </span>
      </div>

      <div>
        <h3 className="font-display text-lg font-extrabold text-heading">{category.name}</h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-mist">
          {category.shortDescription}
        </p>
        <span className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold tracking-wide text-accent transition-colors duration-300 group-hover:text-gold-deep">
          <span aria-hidden="true" className="h-px w-5 bg-gold/70 transition-all duration-300 group-hover:w-9" />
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
