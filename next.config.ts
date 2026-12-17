import type { NextConfig } from "next";

/**
 * مكتبة طيف — Taif Library
 * ---------------------------------------------
 * This project is a 100% static frontend. There is no database,
 * no API and no server runtime dependency.
 *
 * To generate a fully static site (deployable to Netlify /
 * GitHub Pages), run:
 *
 *     NEXT_OUTPUT=export npm run build
 *
 * The static files will be emitted to the `out/` directory.
 *
 * During local preview the app builds as a regular Next.js build so the
 * platform health checks keep working — all pages are still pre-rendered
 * at build time (SSG) and no dynamic server feature is used anywhere.
 */
const isStaticExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
  compress: true,
  // Enable `output: "export"` for static hosting builds.
  output: isStaticExport ? "export" : undefined,
  // Static hosts (e.g. GitHub Pages) resolve directories better with trailing slashes.
  trailingSlash: isStaticExport,
  // On Netlify (Next.js runtime) the optimizer serves responsive WebP/AVIF
  // derivatives — a mobile device only downloads the width it actually needs.
  // `unoptimized: true` is only required for the static-export build where
  // no image-optimization server exists.
  images: isStaticExport
    ? { unoptimized: true }
    : {
        formats: ["image/avif", "image/webp"],
        // Mobile-first sizes keep phones on small (cheap) derivatives.
        deviceSizes: [320, 384, 480, 640, 828, 1080, 1200],
        imageSizes: [16, 32, 48, 64, 96, 112, 128, 256],
        minimumCacheTTL: 86400,
        // Next.js 16 requires the allowed quality list to be declared.
        qualities: [75],
        dangerouslyAllowSVG: false,
        contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
        /**
         * Book covers are hosted by the publishers. Before this list, every card
         * downloaded the full-size original (measured 100 KB – 480 KB each).
         * Through the optimizer a card gets a ~176 px WebP/AVIF derivative.
         */
        remotePatterns: [
          { protocol: "https", hostname: "encrypted-tbn0.gstatic.com" },
          { protocol: "https", hostname: "m.media-amazon.com" },
          { protocol: "https", hostname: "cdn.aseeralkotb.com" },
          { protocol: "https", hostname: "cdn.abjjad.com" },
          { protocol: "https", hostname: "cdn1.booknode.com" },
          { protocol: "https", hostname: "cdn.ysk-book.com" },
          { protocol: "https", hostname: "upload.wikimedia.org" },
          { protocol: "https", hostname: "imgv2-2-f.scribdassets.com" },
          { protocol: "https", hostname: "img.arabiyanetwork.ma" },
          { protocol: "https", hostname: "americanbookworm.com" },
          { protocol: "https", hostname: "bookhomemaster.com" },
          { protocol: "https", hostname: "dardawen.com" },
          { protocol: "https", hostname: "daraltanweer.net" },
          { protocol: "https", hostname: "scontent.frba4-1.fna.fbcdn.net" },
          { protocol: "https", hostname: "scontent.frba4-2.fna.fbcdn.net" },
          { protocol: "https", hostname: "scontent.frba4-3.fna.fbcdn.net" },
        ],
      },
  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
  experimental: {
    // Tree-shake the icon set so mobile JS only ships the icons actually used.
    optimizePackageImports: ["lucide-react"],
    // Keep the stylesheet external (fingerprinted + immutable-cached) instead of
    // inlining it. Inlining puts the 96 KB CSS into every prerendered page *and*
    // again, escaped, into the RSC flight payload: measured 1.23 MB → 0.94 MB of
    // HTML per page and 47 KB gzip per page. One cached request is far cheaper
    // than re-downloading the CSS inside every navigation's HTML.
    inlineCss: false,
  },
  
async headers() {
  return [
    {
      source: "/images/:path*",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    },
    {
      source: "/:file(favicon-32\\.png|apple-touch-icon\\.png)",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    },
  ];
},
poweredByHeader: false,


  /**
   * روابط عامة أنيقة تعيد التوجيه داخلياً إلى الصفحات الحقيقية.
   *
   * الملاحظات:
   * - هذه "rewrites" وليس "redirects": شريط العنوان يعرض الرابط العام
   *   (/library، /explore ...) بينما تُعرض الصفحة الداخلية (/books، /categories...).
   * - باراميترات الاستعلام التي يضيفها الزائر (؟q= &filter= &category= ...) تُمرَّر
   *   كما هي في العنوان، لذا يظل البحث والفلاتر يعملان بعد إعادة التوجيه.
   * - صفحات /new-arrivals و /special-offers صفحات مستقلة حقيقية (لا rewrites) لأن
   *   باراميتر filter ثابت ولا يصل عبر إعادة التوجيه أثناء الترطيب في الصفحات المُسبقة
   *   العرض — راجع src/components/BooksBrowser.tsx.
   * - الصفحات الأصلية لا تزال متاحة عبر روابطها المباشرة (/books ...) —
   *   إعادة التوجيه تخفي الوجهة أثناء التنقّل لكنها ليست حماية أو تشفيراً.
   * - إعادة التوجيه لا تعمل عند التصدير الثابت (output: "export")؛ في هذه الحالة
   *   تُبنى الروابط المباشرة كصفحات مستقلة، أما التشغيل العادي (next build/start)
   *   فيستخدمها كما هي.
   */
  async rewrites() {
    return [
      { source: "/library", destination: "/books" },
      // صفحات الكتب نفسها لم تعد تمر من هنا: المسار الفعلي هو
      // src/app/library/[token]/page.tsx، وهو يتولى أيضاً تحويل الروابط
      // القديمة `/library/<slug>` إلى الرمز الآمن.
      { source: "/explore", destination: "/categories" },
      { source: "/explore/:slug", destination: "/categories/:slug" },
      { source: "/our-story", destination: "/about" },
      { source: "/get-in-touch", destination: "/contact" },
    ];
  },
};

export default nextConfig;
