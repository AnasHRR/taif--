"use client";

import { Moon, Sun } from "lucide-react";
import { cx } from "@/lib/utils";

export const THEME_STORAGE_KEY = "taif-theme";

/**
 * مفتاح تبديل الوضع الليلي/النهاري على شكل شريط منزلق:
 * المقبض يسار = داكن (قمر)، ويمين = نور (شمس).
 * يعتمد صنف `.dark` على <html> (انظر globals.css)، ويُطبَّق قبل أول رسم
 * عبر السكربت المضمّن في src/app/layout.tsx لتجنّب وميض الثيم الخاطئ.
 * لا نقرأ الحالة في React أثناء أول رسم: الموضع والأيقونة يُبدَّلان عبر CSS
 * (dark:) فلا يحدث اختلاف بين الخادم والعميل.
 */
export default function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const root = document.documentElement;
    const nextDark = !root.classList.contains("dark");
    root.classList.toggle("dark", nextDark);
    root.style.colorScheme = nextDark ? "dark" : "light";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // التخزين المحلي معطّل (وضع خاص مثلاً) — يبقى التبديل صالحاً للجلسة
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="تبديل الوضع الليلي والنهاري"
      title="الوضع الليلي يسار — الوضع النهاري يمين"
      className={cx(
        "relative inline-flex h-7 w-14 shrink-0 items-center rounded-full border border-line-strong bg-primary/10 transition-colors duration-300 hover:border-gold dark:bg-gold/20",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute left-1 top-1/2 grid size-5 -translate-y-1/2 translate-x-7 place-items-center rounded-full bg-surface text-gold-deep shadow-card transition-[transform,background-color,color] duration-300 ease-out dark:translate-x-0 dark:bg-gold dark:text-primary"
      >
        <Sun className="size-3.5 dark:hidden" />
        <Moon className="hidden size-3.5 dark:block" />
      </span>
    </button>
  );
}
