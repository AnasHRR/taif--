"use client";

import { Moon, Sun } from "lucide-react";
import { cx } from "@/lib/utils";

export const THEME_STORAGE_KEY = "taif-theme";

/**
 * زر تبديل الوضع الليلي/النهاري.
 * يعتمد صنف `.dark` على <html> (انظر globals.css)، ويُطبَّق قبل أول رسم
 * عبر السكربت المضمّن في src/app/layout.tsx لتجنّب وميض الثيم الخاطئ.
 * لا نقرأ الحالة في React أثناء أول رسم: الأيقونتان تُبدَّلان عبر CSS
 * (dark:hidden / hidden dark:block) فلا يحدث اختلاف بين الخادم والعميل.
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
      className={cx(
        "place-items-center rounded-full text-ink/80 transition-all duration-300 hover:bg-primary hover:text-cream",
        className ?? "grid size-10 sm:size-11",
      )}
      aria-label="تبديل الوضع الليلي والنهاري"
      title="تبديل الوضع الليلي والنهاري"
    >
      <Moon className="size-5 dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-5 dark:block" aria-hidden="true" />
    </button>
  );
}
