import { getBookById, getBookBySlug, type Book } from "@/data/books";
import { bookIdForToken } from "@/lib/book-tokens";

/**
 * حلّ روابط الكتب على الخادم (Server Components / generateStaticParams).
 * لا تُستورد هذه الوحدة في مكوّن عميل: الغرض منها التحقق من الرمز قبل عرض
 * الصفحة، وإرجاع 404 لأي رمز غير معروف.
 */

/** يعيد الكتاب المطابق للرمز، أو undefined إذا كان الرمز غير صالح أو غير موجود */
export function getBookByToken(token: string): Book | undefined {
  const bookId = bookIdForToken(token);
  return bookId ? getBookById(bookId) : undefined;
}

/**
 * رابط قديم (`/library/<slug>` أو `/books/<slug>`) — يبقى مدعوماً
 * لإعادة التوجيه إلى الرمز الجديد دون كسر الروابط المشاركة سابقاً.
 */
export function getBookByLegacyParam(value: string): Book | undefined {
  return getBookBySlug(value);
}
