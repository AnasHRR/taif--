import tokenStore from "@/data/book-tokens.json";

/**
 * رموز روابط الكتب — طبقة العناوين العامة.
 *
 * كل كتاب له رمز عشوائي ثابت (16 حرفاً، ‏~95 بت) وُلّد بـ
 * `crypto.randomBytes()` في scripts/generate-book-tokens.mjs وحُفظ في
 * src/data/book-tokens.json. الرمز لا يُشتق من المعرّف ولا من الـ slug،
 * ولا يمكن استنتاجه أو عكسه إلى بيانات الكتاب.
 *
 * ملاحظة معمارية: هذا المشروع موقع ثابت بلا قاعدة بيانات، لذا يلعب ملف
 * الرموز دور «مجموعة MongoDB» الدائمة. أي انتقال لاحق إلى MongoDB يقتصر
 * على استبدال هذا الملف/الوحدة بمصدر بيانات، دون تغيير أي رابط أو صفحة.
 */

/** عدد أحرف الرمز */
export const BOOK_TOKEN_LENGTH = 16;

/** الشكل المسموح فقط: حروف وأرقام لاتينية بلا شرطات نقطية */
export const BOOK_TOKEN_PATTERN = /^[0-9A-Za-z]{16}$/;

type TokenStore = Record<string, string>;

const tokensByBookId = tokenStore as TokenStore;

/** خريطة معاكسة: رمز ← معرّف كتاب (داخلية، لا تُصدَّر) */
const bookIdByToken = new Map<string, string>(
  Object.entries(tokensByBookId).map(([bookId, token]) => [token, bookId]),
);

/** أقل ما تحتاجه الدوال من كائن الكتاب — يعمل مع Book و SharedBook */
export interface BookRef {
  id: string;
  slug: string;
}

/** رمز الكتاب إن كان مولّداً بعد */
export function getBookToken(book: BookRef | string): string | undefined {
  const id = typeof book === "string" ? book : book.id;
  return tokensByBookId[id];
}

/** هل القيمة رمز كتاب صالح وموجود فعلاً؟ */
export function isBookToken(value: string): boolean {
  return BOOK_TOKEN_PATTERN.test(value) && bookIdByToken.has(value);
}

/** معرّف الكتاب المرتبط برمز — تُستخدم للتحقق ثم الجلب من الكتالوج */
export function bookIdForToken(token: string): string | undefined {
  return bookIdByToken.get(token);
}

/**
 * مسار صفحة الكتاب العام: `/library/<token>`.
 * يعود إلى الـ slug فقط إذا لم يكن للكتاب رمز بعد (كتاب جديد لم يُشغَّل
 * له المولّد)، حفاظاً على عمل الموقع بدل إنتاج رابط مكسور.
 */
export function getBookPath(book: BookRef): string {
  return `/library/${getBookToken(book) ?? book.slug}`;
}
