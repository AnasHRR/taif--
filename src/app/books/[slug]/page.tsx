import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { books, getBookBySlug } from "@/data/books";
import { getBookPath } from "@/lib/book-tokens";
import LegacyBookRedirect from "@/components/LegacyBookRedirect";

/**
 * روابط الكتب القديمة `/books/<slug>` — لا تُعرض بعد اليوم في أي رابط
 * داخلي أو خريطة موقع، وتبقى فقط كجسر تحويل إلى `/library/<token>`
 * حتى لا تتعطّل الروابط المشاركة أو المفهرسة سابقاً.
 */

interface LegacyBookPageProps {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return books.map((book) => ({ slug: book.slug }));
}

export async function generateMetadata({ params }: LegacyBookPageProps): Promise<Metadata> {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) {
    return { title: "الكتاب غير موجود", robots: { index: false, follow: false } };
  }

  return {
    title: `${book.title} — ${book.author}`,
    description: book.description,
    alternates: { canonical: getBookPath(book) },
    robots: { index: false, follow: true },
  };
}

export default async function LegacyBookPage({ params }: LegacyBookPageProps) {
  const { slug } = await params;
  const book = getBookBySlug(slug);
  if (!book) notFound();

  return <LegacyBookRedirect href={getBookPath(book)} bookTitle={book.title} />;
}
