"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Loader2 } from "lucide-react";

interface LegacyBookRedirectProps {
  /** الرابط الآمن الجديد `/library/<token>` */
  href: string;
  bookTitle: string;
}

/**
 * جسر الروابط القديمة: صفحة `/books/<slug>` أو `/library/<slug>` كانت
 * تُعرض سابقاً، والآن تحوّل الزائر إلى الرابط الآمن الجديد.
 *
 * - `<meta http-equiv="refresh">` يعمل حتى قبل تحميل JavaScript، لذا تبقى
 *   الروابط القديمة صالحة في التطبيقات التي تفتح الرابط دون تشغيل السكربت.
 * - `router.replace` يحدّث العنوان دون إضافة الصفحة القديمة إلى سجل التنقل.
 */
export default function LegacyBookRedirect({ href, bookTitle }: LegacyBookRedirectProps) {
  const router = useRouter();

  useEffect(() => {
    router.replace(href);
  }, [href, router]);

  return (
    <section className="shell flex min-h-[55vh] flex-col items-center justify-center py-20 text-center">
      <meta httpEquiv="refresh" content={`0; url=${href}`} />
      <span className="grid size-16 place-items-center rounded-full bg-gold/15 text-gold-deep">
        <BookOpen className="size-8" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-display text-xl font-extrabold text-primary">
        جارٍ نقلك إلى صفحة «{bookTitle}»
      </h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-mist">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        حدّثنا روابط الكتب إلى صيغة أكثر أماناً
      </p>
      <Link
        href={href}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-extrabold text-cream shadow-card transition-colors hover:bg-secondary"
      >
        متابعة إلى الصفحة
      </Link>
    </section>
  );
}
