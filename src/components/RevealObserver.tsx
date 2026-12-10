"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * مراقب واحد لكل عناصر [data-reveal] في الصفحة.
 *
 * IntersectionObserver مشترك واحد بدل عشرات المراقبات على الأجهزة الضعيفة،
 * ويُعاد مسح العناصر الجديدة عند كل تنقّل (التخطيط لا يُعاد تركيبه).
 */
let sharedObserver: IntersectionObserver | null = null;

function getSharedObserver(): IntersectionObserver {
  if (sharedObserver) return sharedObserver;
  sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        sharedObserver?.unobserve(entry.target);
      }
    },
    { threshold: 0, rootMargin: "0px 0px -40px 0px" },
  );
  return sharedObserver;
}

export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)");
    if (targets.length === 0) return;

    // شبكة أمان: بيئات بلا IntersectionObserver تعرض المحتوى فوراً
    if (typeof IntersectionObserver === "undefined") {
      targets.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = getSharedObserver();
    targets.forEach((element) => observer.observe(element));
    return () => {
      targets.forEach((element) => observer.unobserve(element));
    };
  }, [pathname]);

  return null;
}
