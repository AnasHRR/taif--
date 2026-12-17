"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  ChevronLeft,
  Home,
  Info,
  LayoutGrid,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  Search,
  ShoppingBasket,
  Sparkles,
  Tag,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { storeConfig } from "@/config/store";
import { navLinks } from "@/config/navigation";
import { buildGreetingMessage, getWhatsAppUrl } from "@/lib/whatsapp";
import { useCart } from "@/hooks/useCart";
import { useLibrary } from "@/context/LibraryContext";
import { cx } from "@/lib/utils";
import ThemeToggle from "@/components/ThemeToggle";

/** البحث التفاعلي — يُحمَّل عند الحاجة فقط (ليس في مسار الرسم الأول). */
const HeaderSearch = dynamic(() => import("@/components/HeaderSearch"), { ssr: false });

/** أيقونة لكل رابط تنقّل — تُستخدم في قائمة الجوال بدل الأرقام */
const navIcons: Record<string, LucideIcon> = {
  "/": Home,
  "/library": BookOpen,
  "/explore": LayoutGrid,
  "/new-arrivals": Sparkles,
  "/special-offers": Tag,
  "/our-story": Info,
  "/get-in-touch": Mail,
};

function isLinkActive(href: string, pathname: string, altPaths: string[] = []): boolean {
  if (href.includes("?")) return false;
  if (href === "/") return pathname === "/";
  // مع rewrites قد يعيد usePathname المسار الداخلي، فنفحص الرابط العام ووجهته الداخلية معاً
  const bases = [href, ...altPaths];
  return bases.some((base) => pathname === base || pathname.startsWith(`${base}/`));
}

export default function Header() {
  const pathname = usePathname();
  const { count, openCart } = useCart();
  const { count: libraryCount } = useLibrary();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Hydration safety: the nav "active" style depends on `usePathname()`,
  // which differs between the static prerender (the internal path, e.g.
  // /books) and the client after a rewrite (the public path, e.g.
  // /library), and can also be `null` on the server. Rendering it on the
  // first pass makes the server HTML differ from the client HTML.
  // Defer it to after hydration so both sides render the same non-active
  // style, then update without a hydration error.
  const [activePathname, setActivePathname] = useState<string | null>(null);

  useEffect(() => {
    setActivePathname(pathname);
  }, [pathname]);

  // rAF-throttled scroll listener: at most one layout read per frame and no
  // synchronous `window.scrollY` read during mount (avoids forced reflow).
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 10);
    };
    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    frame = window.requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // إغلاق قائمة الجوال عند تغيّر الصفحة
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // منع تمرير الصفحة خلف لوحة الجوال المفتوحة
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  return (
    <>
      {/* الشريط العلوي الرفيع */}
      <div className="relative z-50 bg-primary-deep text-cream/85">
        <div className="shell flex items-center justify-between gap-4 py-2 text-[11px] sm:text-xs">
          <a
            href={`tel:${storeConfig.phoneRaw}`}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-gold-light"
          >
            <Phone className="size-3.5 text-gold" aria-hidden="true" />
            <span dir="ltr">{storeConfig.phoneDisplay}</span>
          </a>
          <p className="hidden items-center gap-1.5 sm:inline-flex">
            <Truck className="size-3.5 text-gold" aria-hidden="true" />
            توصيل لجميع المدن — تأكيد الطلب والدفع عبر واتساب
          </p>
          <a
            href={getWhatsAppUrl(buildGreetingMessage())}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-gold-light transition-colors hover:text-gold"
          >
            <MessageCircle className="size-3.5" aria-hidden="true" />
            راسلنا الآن
          </a>
        </div>
      </div>

      {/* الترويسة الرئيسية */}
      <header
        className={cx(
          // `backdrop-blur` + `transition-all` on a sticky full-width bar made the
          // browser re-blur the whole viewport on every scroll frame (measured:
          // main source of long tasks while scrolling). The bar is already 95%
          // opaque, so the blur was nearly invisible — it is removed and only the
          // colours animate now, which keeps the same look at no scroll cost.
          "sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-500",
          scrolled ? "border-line bg-page/95 shadow-card" : "border-transparent bg-page",
        )}
      >
        <div className="shell flex h-16 items-center justify-between gap-3 sm:h-[4.5rem]">
          {/* الشعار */}
          <Link
            href="/"
            className="group flex items-center gap-3 outline-none"
            aria-label="مكتبة طيف — الصفحة الرئيسية"
          >
            <span className="relative block size-11 shrink-0 overflow-hidden rounded-2xl bg-primary-deep shadow-gold ring-1 ring-gold/60 transition-transform duration-300 group-hover:scale-105 sm:size-14">
              {/* الشعار يُعرض بعرض 44/56px فقط — لا حاجة لأولوية LCP ولا لدقة 1070px */}
              <Image
                src="/images/logo.webp"
                alt="شعار مكتبة طيف"
                width={56}
                height={56}
                sizes="(max-width: 640px) 44px, 56px"
                fetchPriority="low"
                className="size-full object-contain"
              />
            </span>
            <span className="flex flex-col">
              <span className="font-display text-xl font-black text-heading transition-colors group-hover:text-accent sm:text-2xl">
                {storeConfig.name}
              </span>
              <span className="hidden text-[10px] font-medium tracking-[0.22em] text-gold-deep sm:block">
                بيــن الــنــجــوم تـــولـــد الــحــكــايــات
              </span>
            </span>
          </Link>

          {/* روابط سطح المكتب */}
          <nav aria-label="التنقل الرئيسي" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navLinks.map((link) => {
                const active = isLinkActive(link.href, activePathname ?? "", link.altPaths);
                return (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className={cx(
                        "relative rounded-full px-3.5 py-2 text-[15px] font-semibold transition-colors duration-300",
                        active ? "text-accent" : "text-ink/75 hover:text-heading",
                      )}
                    >
                      {link.label}
                      <span
                        aria-hidden="true"
                        className={cx(
                          "absolute inset-x-4 -bottom-0.5 h-0.5 rounded-full bg-gold transition-transform duration-300",
                          active ? "scale-x-100" : "scale-x-0",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* الإجراءات */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* على الشاشات الصغيرة ينتقل الزر إلى قائمة الجوال توفيراً للمساحة */}
            <ThemeToggle className="hidden sm:inline-flex" />

            <Link
              href="/my-library"
              className="relative hidden size-10 place-items-center rounded-full text-ink/80 transition-all duration-300 hover:bg-primary hover:text-cream sm:grid sm:size-11"
              aria-label={`مكتبتي — ${libraryCount} كتب محفوظة`}
              title="مكتبتي"
            >
              <BookMarked className="size-5" aria-hidden="true" />
              {libraryCount > 0 ? (
                <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 font-display text-[11px] font-black text-primary shadow-gold ring-2 ring-page">
                  {libraryCount}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-10 place-items-center rounded-full text-ink/80 transition-all duration-300 hover:bg-primary hover:text-cream sm:size-11"
              aria-label="فتح البحث"
            >
              <Search className="size-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative grid size-10 place-items-center rounded-full text-ink/80 transition-all duration-300 hover:bg-primary hover:text-cream sm:size-11"
              aria-label={`سلة المشتريات — ${count} عناصر`}
            >
              <ShoppingBasket className="size-5" aria-hidden="true" />
              {count > 0 ? (
                <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 font-display text-[11px] font-black text-primary shadow-gold ring-2 ring-page">
                  {count}
                </span>
              ) : null}
            </button>

            <a
              href={getWhatsAppUrl(buildGreetingMessage())}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden size-10 place-items-center rounded-full border border-[#25d366]/40 text-[#128050] transition-all duration-300 hover:bg-[#25d366] hover:text-white sm:grid sm:size-11"
              aria-label="تواصل عبر واتساب"
            >
              <MessageCircle className="size-5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="grid size-10 place-items-center rounded-full text-ink/80 transition-all duration-300 hover:bg-primary hover:text-cream lg:hidden"
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

      </header>

      {/* قائمة الجوال — لوحة تنزلق من اليسار إلى اليمين */}
      <div
        className={cx(
          "fixed inset-0 z-[60] lg:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none",
        )}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        {/* الخلفية المعتمة خلف اللوحة */}
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setMenuOpen(false)}
          aria-label="إغلاق القائمة"
          className={cx(
            "absolute inset-0 bg-primary-deep/55 backdrop-blur-sm transition-opacity duration-300",
            menuOpen ? "opacity-100" : "opacity-0",
          )}
        />

        <nav
          aria-label="قائمة الجوال"
          className={cx(
            "absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-page shadow-luxe transition-transform duration-300 ease-out",
            menuOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="font-display text-lg font-black text-heading">القائمة</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="grid size-9 place-items-center rounded-full text-ink/70 transition-colors hover:bg-sand hover:text-heading"
              aria-label="إغلاق القائمة"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <ul className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {navLinks.map((link) => {
              const Icon = navIcons[link.href] ?? BookOpen;
              const active = isLinkActive(link.href, activePathname ?? "", link.altPaths);
              return (
                <li key={link.href + link.label}>
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex items-center justify-between rounded-2xl px-4 py-3 font-display text-base font-bold transition-colors",
                      active
                        ? "bg-primary text-cream"
                        : "text-ink/80 hover:bg-sand hover:text-heading",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={cx("size-5", active ? "text-gold-light" : "text-gold-deep")}
                        aria-hidden="true"
                      />
                      {link.label}
                    </span>
                    <ChevronLeft
                      className={cx("size-4", active ? "text-cream/60" : "text-ink/30")}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}

            <li>
              <Link
                href="/my-library"
                onClick={() => setMenuOpen(false)}
                aria-current={activePathname === "/my-library" ? "page" : undefined}
                className={cx(
                  "flex items-center justify-between rounded-2xl px-4 py-3 font-display text-base font-bold transition-colors",
                  activePathname === "/my-library"
                    ? "bg-primary text-cream"
                    : "text-ink/80 hover:bg-sand hover:text-heading",
                )}
              >
                <span className="flex items-center gap-3">
                  <BookMarked
                    className={cx(
                      "size-5",
                      activePathname === "/my-library" ? "text-gold-light" : "text-gold-deep",
                    )}
                    aria-hidden="true"
                  />
                  مكتبتي
                </span>
                {libraryCount > 0 ? (
                  <span className="grid min-w-6 place-items-center rounded-full bg-gold px-1.5 py-0.5 font-display text-[11px] font-black text-primary">
                    {libraryCount}
                  </span>
                ) : (
                  <ChevronLeft className="size-4 text-ink/30" aria-hidden="true" />
                )}
              </Link>
            </li>

            <li className="pt-1">
              <div className="flex items-center justify-between rounded-2xl px-4 py-2">
                <span className="font-display text-base font-bold text-ink/80">الوضع الليلي</span>
                <ThemeToggle />
              </div>
            </li>
          </ul>

          <div className="border-t border-line p-4">
            <a
              href={getWhatsAppUrl(buildGreetingMessage())}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#25d366] px-4 py-3.5 font-display font-bold text-white shadow-card"
            >
              <MessageCircle className="size-5" aria-hidden="true" />
              تواصل معنا عبر واتساب
            </a>
          </div>
        </nav>
      </div>

      <HeaderSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
