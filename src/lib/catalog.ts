import { books, type Book } from "@/data/books";
import { getCategoryBySlug } from "@/data/categories";
import { getBookPath } from "@/lib/book-tokens";

/**
 * لقطة خفيفة من الكتالوج تُمرَّر إلى مكوّنات العميل (المكتبة الشخصية والمساعد).
 *
 * لا نرسل الوصف الكامل ولا بيانات النشر إلى المتصفح؛ بطاقات المكتبة تحتاج
 * العنوان والمؤلف والغلاف والسعر وحالة التوفر فقط. الوصف الكامل يبقى في
 * صفحات الكتب على الخادم ويُستخدم في سياق المساعد على الخادم أيضاً.
 */
export interface CatalogBook {
  id: string;
  slug: string;
  /** رابط صفحة الكتاب الجاهز (رمز آمن) */
  path: string;
  title: string;
  author: string;
  category: string;
  categoryName: string;
  price: number;
  oldPrice?: number;
  image?: string;
  available: boolean;
  rating: number;
  isNew: boolean;
}

export function toCatalogBook(book: Book): CatalogBook {
  return {
    id: book.id,
    slug: book.slug,
    path: getBookPath(book),
    title: book.title,
    author: book.author,
    category: book.category,
    categoryName: getCategoryBySlug(book.category)?.name ?? book.category,
    price: book.price,
    ...(book.oldPrice ? { oldPrice: book.oldPrice } : {}),
    ...(book.image ? { image: book.image } : {}),
    available: book.available,
    rating: book.rating,
    isNew: book.isNew,
  };
}

/** لقطة كاملة للكتالوج — تُبنى مرة واحدة على الخادم */
export const catalog: CatalogBook[] = books.map(toCatalogBook);

const catalogById = new Map(catalog.map((book) => [book.id, book]));

/** بحث بالمعرّف فقط — المعرّفات هي ما يعيده المساعد بعد التحقق */
export function getCatalogBook(id: string): CatalogBook | undefined {
  return catalogById.get(id);
}
