"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * مراقب واحد لكل عناصر [data-reveal] في الصفحة.
 *
 * IntersectionObserver مشترك واحد بدل عشرات المراقبات على الأجهزة الضعيفة،
 * ويُعاد مسح العناصر الجديدة عند كل تنقّل (التخطيط لا يُعاد تركيبه).
 *
 * وله مهمة ثانية: تشغيل الحركات الزخرفية المستمرة (النجوم، الشريط المتحرك،
 * الكتب الطافية) فقط عندما يكون قسمها على الشاشة. الحركة المستمرة خارج
 * الشاشة تظل تشغل المُركِّب في كل إطار — وهذا سبب رئيسي لتقطيع التمرير.
 */
let sharedObserver: IntersectionObserver | null = null;
let motionObserver: IntersectionObserver | null = null;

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

function getMotionObserver(): IntersectionObserver {
  if (motionObserver) return motionObserver;
  // هامش بسيط: تبدأ الحركة قبل ظهور العنصر بقليل فلا تُرى «قفزة» عند الدخول.
  motionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("motion-on", entry.isIntersecting);
      }
    },
    { rootMargin: "160px 0px" },
  );
  return motionObserver;
}

export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const hasObserver = typeof IntersectionObserver !== "undefined";

    const revealTargets = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)");
    const motionTargets = document.querySelectorAll<HTMLElement>("[data-motion-gate]");
    if (revealTargets.length === 0 && motionTargets.length === 0) return;

    // شبكة أمان: بيئات بلا IntersectionObserver تعرض المحتوى وتشغّل الحركة فوراً
    if (!hasObserver) {
      revealTargets.forEach((element) => element.classList.add("is-visible"));
      motionTargets.forEach((element) => element.classList.add("motion-on"));
      return;
    }

    const revealObserver = getSharedObserver();
    revealTargets.forEach((element) => revealObserver.observe(element));

    const motion = getMotionObserver();
    motionTargets.forEach((element) => motion.observe(element));

    return () => {
      revealTargets.forEach((element) => revealObserver.unobserve(element));
      motionTargets.forEach((element) => motion.unobserve(element));
    };
  }, [pathname]);

  return null;
}
