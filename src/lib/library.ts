/**
 * نموذج المكتبة الشخصية — يُحفظ محلياً في متصفح الزائر فقط.
 *
 * كل كتاب يظهر مرة واحدة في المكتبة (منع التكرار)، ويمكن أن يكون مفضّلاً
 * وفي الوقت نفسه ضمن قائمة قراءة. هذا الفصل بين «المفضلة» و«حالة القراءة»
 * يمنح الزائر مرونة أكبر من نموذج يحوّل التصنيفات إلى مجموعات متعارضة.
 */

export const READING_STATUSES = ["want", "reading", "finished"] as const;

export type ReadingStatus = (typeof READING_STATUSES)[number];

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
  want: "أريد أن أقرأ",
  reading: "أقرأ الآن",
  finished: "أنهيت",
};

export interface LibraryEntry {
  bookId: string;
  favorite: boolean;
  status: ReadingStatus | null;
  addedAt: string;
  updatedAt: string;
}

/** الحد الأقصى لحجم المكتبة المحلية — حماية من تخزين تالف أو ضخم */
export const MAX_LIBRARY_ENTRIES = 200;

export const LIBRARY_STORAGE_KEY = "taif-library-v1";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const BOOK_ID_PATTERN = /^book-\d{3}$/;

export function isReadingStatus(value: unknown): value is ReadingStatus {
  return typeof value === "string" && (READING_STATUSES as readonly string[]).includes(value);
}

export function isLibraryEntry(value: unknown): value is LibraryEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.bookId === "string" &&
    BOOK_ID_PATTERN.test(entry.bookId) &&
    typeof entry.favorite === "boolean" &&
    (entry.status === null || isReadingStatus(entry.status)) &&
    typeof entry.addedAt === "string" &&
    ISO_DATE_PATTERN.test(entry.addedAt) &&
    typeof entry.updatedAt === "string" &&
    ISO_DATE_PATTERN.test(entry.updatedAt)
  );
}

/**
 * يقرأ قيمة LocalStorage بأمان: يتجاهل أي مدخل تالف بدل أن يعطّل الصفحة،
 * ويمنع تكرار المعرّفات (آخر مدخل يفوز) ويقصّ الحجم الأقصى.
 */
export function parseStoredLibrary(raw: string | null): LibraryEntry[] {
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const byId = new Map<string, LibraryEntry>();
    for (const item of parsed) {
      if (!isLibraryEntry(item)) continue;
      byId.set(item.bookId, item);
      if (byId.size >= MAX_LIBRARY_ENTRIES) break;
    }
    return [...byId.values()];
  } catch {
    return [];
  }
}

/** مدخل جديد بحالة نظيفة */
export function createLibraryEntry(
  bookId: string,
  options: { favorite?: boolean; status?: ReadingStatus | null; now?: number } = {},
): LibraryEntry {
  const timestamp = new Date(options.now ?? Date.now()).toISOString();
  return {
    bookId,
    favorite: options.favorite ?? false,
    status: options.status ?? null,
    addedAt: timestamp,
    updatedAt: timestamp,
  };
}

/** مدخل مشترك من رابط قراءة — بلا تواريخ لمنع أي تتبّع */
export interface SharedLibraryEntry {
  bookId: string;
  favorite: boolean;
  status: ReadingStatus | null;
}

const SHARE_VERSION = 1;
const MAX_SHARE_LENGTH = 6000;

function toBase64Url(value: string): string {
  return btoa(value).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  return atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
}

/**
 * يحوّل المكتبة إلى نص مضغوط لرابط المشاركة `/my-library?list=...`.
 * الرابط يحتوي معرّفات الكتب وحالات القراءة فقط — لا أسعار ولا بيانات شخصية،
 * والمحتوى كله عام أصلاً، لذا لا نحتاج تشفيراً هنا.
 */
export function encodeReadingList(entries: LibraryEntry[]): string {
  const payload = {
    v: SHARE_VERSION,
    e: entries.slice(0, MAX_LIBRARY_ENTRIES).map((entry) => [
      entry.bookId,
      entry.favorite ? 1 : 0,
      entry.status ?? "",
    ]),
  };
  return toBase64Url(JSON.stringify(payload));
}

/** يفكّ رابط القراءة ويتحقق من كل حقل؛ يعيد null عند أي تلف */
export function decodeReadingList(value: string | null | undefined): SharedLibraryEntry[] | null {
  if (!value || value.length > MAX_SHARE_LENGTH) return null;

  try {
    const parsed: unknown = JSON.parse(fromBase64Url(value));
    if (typeof parsed !== "object" || parsed === null) return null;

    const payload = parsed as Record<string, unknown>;
    if (payload.v !== SHARE_VERSION || !Array.isArray(payload.e)) return null;
    if (payload.e.length === 0 || payload.e.length > MAX_LIBRARY_ENTRIES) return null;

    const seen = new Set<string>();
    const entries: SharedLibraryEntry[] = [];

    for (const item of payload.e) {
      if (!Array.isArray(item) || item.length !== 3) return null;
      const [bookId, favorite, status] = item;
      if (typeof bookId !== "string" || !BOOK_ID_PATTERN.test(bookId)) return null;
      if (favorite !== 0 && favorite !== 1) return null;
      if (status !== "" && !isReadingStatus(status)) return null;
      if (seen.has(bookId)) continue;
      seen.add(bookId);
      entries.push({
        bookId,
        favorite: favorite === 1,
        status: status === "" ? null : status,
      });
    }

    return entries.length > 0 ? entries : null;
  } catch {
    return null;
  }
}
