# مكتبة طيف — Phantom Library

موقع مكتبة عربية ثابت يعمل ببيانات محلية 100% — بدون MongoDB أو Vercel أو أي خدمة خارجية.

## التشغيل محلياً

```bash
npm install
npm run dev        # http://localhost:3000
```

## البناء للمعاينة

```bash
npm run build
npm start
```

## البيانات والأصول

- **الكتالوج:** `src/data/books.ts` — 56 عنواناً مستخرجة من ملف `most_popular_novels_list.xlsx`.
- **التصنيفات:** `src/data/categories.ts`.
- **أغلفة الكتب:** `public/images/books/*.svg` — ملفات محلية تُعرض مباشرةً دون أي طلب خارجي.
- **فيديو ترويسة المكتبة:** `public/videos/library-hero.mp4` مع غلاف `public/images/banners/library-hero-poster.webp`.

لتعديل الكتب، حرّر `src/data/books.ts` مباشرةً. لا توجد قاعدة بيانات ولا متغيرات اتصال مطلوبة.
