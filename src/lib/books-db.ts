import type { Document, WithId } from "mongodb";
import type { Book } from "@/data/books";
import { getBooksCollectionName, getMongoDb } from "@/lib/mongodb";

type MongoBookDoc = WithId<Document> & {
  id?: string;
  slug?: string;
  title?: string;
  author?: string;
  category?: string;
  price?: number;
  oldPrice?: number;
  image?: string;
  imageUrl?: string;
  cover?: string;
  description?: string;
  pages?: number;
  publisher?: string;
  year?: number;
  language?: string;
  rating?: number;
  featured?: boolean;
  isNew?: boolean;
  available?: boolean;
};

function normalizeImage(doc: MongoBookDoc): string | undefined {
  const raw = doc.image ?? doc.imageUrl ?? doc.cover;
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function mapMongoBook(doc: MongoBookDoc): Book {
  const id = typeof doc.id === "string" && doc.id.trim() ? doc.id.trim() : String(doc._id);
  const slug = typeof doc.slug === "string" && doc.slug.trim() ? doc.slug.trim() : id;
  const oldPrice =
    typeof doc.oldPrice === "number" && Number.isFinite(doc.oldPrice) && doc.oldPrice > 0
      ? doc.oldPrice
      : undefined;

  return {
    id,
    slug,
    title: typeof doc.title === "string" ? doc.title : "",
    author: typeof doc.author === "string" ? doc.author : "",
    category: typeof doc.category === "string" ? doc.category : "novels",
    price: typeof doc.price === "number" && Number.isFinite(doc.price) ? doc.price : 0,
    ...(oldPrice !== undefined ? { oldPrice } : {}),
    ...(normalizeImage(doc) ? { image: normalizeImage(doc) } : {}),
    description: typeof doc.description === "string" ? doc.description : "",
    pages: typeof doc.pages === "number" && Number.isFinite(doc.pages) ? doc.pages : 0,
    publisher: typeof doc.publisher === "string" ? doc.publisher : "",
    year: typeof doc.year === "number" && Number.isFinite(doc.year) ? doc.year : 0,
    language: typeof doc.language === "string" && doc.language.trim() ? doc.language : "العربية",
    rating: typeof doc.rating === "number" && Number.isFinite(doc.rating) ? doc.rating : 4.5,
    featured: Boolean(doc.featured),
    isNew: Boolean(doc.isNew),
    available: doc.available !== false,
  };
}

async function getBooksCollection() {
  const db = await getMongoDb();
  return db.collection<MongoBookDoc>(getBooksCollectionName());
}

export async function getAllBooks(): Promise<Book[]> {
  const collection = await getBooksCollection();
  const docs = await collection.find({}).toArray();
  return docs.map(mapMongoBook);
}

export async function getBookBySlugFromDb(slug: string): Promise<Book | undefined> {
  const collection = await getBooksCollection();
  const doc = await collection.findOne({ $or: [{ slug }, { id: slug }] });
  return doc ? mapMongoBook(doc) : undefined;
}

export async function getBookByIdFromDb(id: string): Promise<Book | undefined> {
  const collection = await getBooksCollection();
  const doc = await collection.findOne({ id });
  return doc ? mapMongoBook(doc) : undefined;
}

export async function getBooksByCategoryFromDb(categorySlug: string): Promise<Book[]> {
  const collection = await getBooksCollection();
  const docs = await collection.find({ category: categorySlug }).toArray();
  return docs.map(mapMongoBook);
}

export async function getFeaturedBooksFromDb(limit?: number): Promise<Book[]> {
  const collection = await getBooksCollection();
  const cursor = collection.find({ featured: true });
  if (typeof limit === "number") cursor.limit(limit);
  const docs = await cursor.toArray();
  return docs.map(mapMongoBook);
}

export async function getNewBooksFromDb(limit?: number): Promise<Book[]> {
  const collection = await getBooksCollection();
  const cursor = collection.find({ isNew: true });
  if (typeof limit === "number") cursor.limit(limit);
  const docs = await cursor.toArray();
  return docs.map(mapMongoBook);
}

export async function getOfferBooksFromDb(limit?: number): Promise<Book[]> {
  const collection = await getBooksCollection();
  const cursor = collection.find({
    oldPrice: { $exists: true, $gt: 0 },
    $expr: { $gt: ["$oldPrice", "$price"] },
  });
  if (typeof limit === "number") cursor.limit(limit);
  const docs = await cursor.toArray();
  return docs.map(mapMongoBook);
}

export async function getRelatedBooksFromDb(book: Book, limit = 4): Promise<Book[]> {
  const collection = await getBooksCollection();
  const sameCategoryDocs = await collection
    .find({ category: book.category, id: { $ne: book.id } })
    .limit(limit)
    .toArray();

  if (sameCategoryDocs.length >= limit) {
    return sameCategoryDocs.map(mapMongoBook);
  }

  const remaining = limit - sameCategoryDocs.length;
  const otherDocs = await collection
    .find({ category: { $ne: book.category }, id: { $ne: book.id } })
    .limit(remaining)
    .toArray();

  return [...sameCategoryDocs, ...otherDocs].map(mapMongoBook);
}

export async function getCategoryCountsFromDb(): Promise<Record<string, number>> {
  const collection = await getBooksCollection();
  const rows = await collection
    .aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ])
    .toArray();

  return rows.reduce<Record<string, number>>((acc, row) => {
    if (typeof row._id === "string" && row._id) {
      acc[row._id] = row.count;
    }
    return acc;
  }, {});
}
