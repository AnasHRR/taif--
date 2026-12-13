import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cairo, Tajawal } from "next/font/google";
import "./globals.css";

import { storeConfig } from "@/config/store";
import { getOrganizationSchema, getWebSiteSchema } from "@/lib/schema";
import { CartProvider } from "@/context/CartContext";
import { LibraryProvider } from "@/context/LibraryContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CartOverlays from "@/components/CartOverlays";
import WhatsAppButton from "@/components/WhatsAppButton";
import AssistantWidget from "@/components/assistant/AssistantWidget";
import RevealObserver from "@/components/RevealObserver";

/**
 * يُطبَّق قبل أول رسم: يقرأ الثيم المحفوظ (أو تفضيل النظام) ويضيف
 * الصنف `.dark` على <html>، فلا يظهر الموقع بلون خاطئ ثم ينقلب.
 * السكربت صغير ومضمّن (بدون طلب شبكة) ويعمل حتى لو تعطّل التخزين.
 */
const themeScript = `(function(){try{var s=localStorage.getItem("taif-theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

/**
 * Arabic fonts via next/font (instead of @fontsource CSS imports):
 * - display: swap prevents invisible text while the font loads (FCP).
 * - adjustFontFallback generates size-adjusted fallback metrics so the
 *   swap does not reflow Arabic headings (CLS).
 * - preload makes the browser fetch the critical Cairo face early (LCP).
 * Weights trimmed to what the design actually uses (400/500/700 body + Cairo Variable).
 */
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: "variable",
  variable: "--font-cairo",
  display: "swap",
  preload: true,
  fallback: ["Tajawal", "system-ui", "sans-serif"],
  adjustFontFallback: true,
});

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
  preload: false,
  fallback: ["system-ui", "sans-serif"],
  adjustFontFallback: true,
});

const arabicKeywords = [
  "مكتبة طيف",
  "مكتبة إلكترونية",
  "مكتبة طيف للكتب",
  "كتب وروايات",
  "شراء الكتب عبر الإنترنت",
  "أفضل الكتب",
  "كتب ثقافية",
  "كتب تعليمية",
  "كتب عربية",
  "تصنيفات الكتب",
  "أحدث الكتب",
  "عالم القراءة",
];

const englishKeywords = [
  "Phantom Library",
  "Online Book Library",
  "Books and Novels",
  "Explore Books",
  "Digital Reading",
  "Book Collections",
  "New Books",
  "Book Categories",
];

const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  process.env.GOOGLE_SITE_VERIFICATION ||
  "vToa0-ek-87Kihl1CF3mEQpcn0pTUdVFnEXfZzTTQxY";

export const metadata: Metadata = {
  metadataBase: new URL(storeConfig.siteUrl),
  title: {
    default: storeConfig.title,
    template: `%s | ${storeConfig.name}`,
  },
  description: storeConfig.description,
  keywords: [...arabicKeywords, ...englishKeywords],
  authors: [{ name: `${storeConfig.name} | ${storeConfig.nameLatin}`, url: storeConfig.siteUrl }],
  creator: `${storeConfig.name} | ${storeConfig.nameLatin}`,
  publisher: `${storeConfig.name} | ${storeConfig.nameLatin}`,
  applicationName: `${storeConfig.name} | ${storeConfig.nameLatin}`,
  alternates: {
    canonical: "./",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "ar_MA",
    siteName: storeConfig.name,
    title: "مكتبة طيف | بين صفحات الكتب تبدأ الحكايات",
    description:
      "وجهتك العربية الفاخرة للكتب — مختارات مدروسة وأسعار مناسبة وطلب سهل عبر واتساب.",
    images: [{ url: "/images/banners/hero.webp", width: 1600, height: 901, alt: "مكتبة طيف — مكتبة كونية بين النجوم" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${storeConfig.title} — ${storeConfig.nameLatin}`,
    description: storeConfig.description,
    images: ["/images/banners/hero.webp"],
  },
  icons: {
    icon: [{ url: "/favicon-32.png", type: "image/png", sizes: "32x32" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  verification: googleVerification ? { google: googleVerification } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#24102f",
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const websiteSchema = getWebSiteSchema();
  const organizationSchema = getOrganizationSchema();

  return (
    // suppressHydrationWarning: browser extensions (Grammarly, translators,
    // dark-mode add-ons) inject attributes onto <html>/<body> before React
    // hydrates. Ignoring those attribute diffs is the recommended fix for
    // extension-caused hydration errors; it does not silence real app diffs.
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth" suppressHydrationWarning className={`${cairo.variable} ${tajawal.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body suppressHydrationWarning className="flex min-h-screen flex-col bg-page font-sans text-ink antialiased">
        <CartProvider>
          <LibraryProvider>
            <Header />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <CartOverlays />
            <WhatsAppButton />
            <AssistantWidget />
            <RevealObserver />
          </LibraryProvider>
        </CartProvider>
      </body>
    </html>
  );
}
