import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** تأخير الظهور بالمللي ثانية لعمل تتابع جميل */
  delay?: number;
}

/**
 * يكشف المحتوى بحركة ناعمة عند دخوله مجال الرؤية.
 *
 * مكوّن خادم بالكامل: يضع `data-reveal` على العنصر فقط، ويتولّى
 * <RevealObserver /> (مكوّن عميل واحد في التخطيط الجذري) إضافة
 * `is-visible` عبر IntersectionObserver مشترك.
 *
 * لماذا ليس مكوّن عميل؟ لأن أي مكوّن عميل يستقبل محتوى خادمياً كـ children
 * يجعل Next.js يسلسل شجرة المحتوى كاملة داخل حِمل RSC (flight payload)
 * المضمّن في HTML — أي تكرار لكل بطاقات الكتب والأقسام. فصل المراقب
 * يُبقي الشجرة على الخادم فقط ويقلّص HTML والتحليل على الخيط الرئيسي.
 */
export default function Reveal({ children, className, delay = 0 }: RevealProps) {
  return (
    <div
      data-reveal=""
      className={cx("reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}
