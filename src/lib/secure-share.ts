import {
  base64UrlDecode,
  base64UrlEncode,
  encodeUrlComponent,
} from "@/lib/url-codec";

/**
 * روابط المشاركة المشفّرة — تشفير متماثل AES-256-GCM داخل المتصفح.
 *
 * الفكرة:
 * - يُشفَّر محتوى الرابط (كتاب أو سلة) بمفتاح عشوائي جديد لكل رابط.
 * - يوضع النص المشفّر في استعلام الرابط `?d=...`، ويبقى المفتاح في
 *   الجزء الأخير من العنوان `#k=...` الذي لا يُرسَل إلى أي خادم ولا يظهر
 *   في سجلاته أو في ترويسة Referer.
 * - الرابط لا يحتاج قاعدة بيانات ولا خادماً: أي متصفح يملك الرابط كاملاً
 *   يستطيع فك تشفيره محلياً.
 *
 * تنبيه أمني: هذه حماية «الرابط السري» — من يملك الرابط كاملاً يملك المفتاح.
 * الهدف هو إبقاء المحتوى خارج سجلات الخوادم ومنع قراءته العابرة، وليس
 * منع من وصل إليه الرابط عمداً.
 */

export const SHARE_PATH = "/shared";

const TOKEN_PREFIX = "v1";
const ALGORITHM = "AES-GCM";
const KEY_BYTES = 32; // AES-256
const IV_BYTES = 12;
const MAX_TOKEN_LENGTH = 32_000;
const MAX_KEY_LENGTH = 64;
const MAX_ITEMS = 50;
const MAX_QUANTITY = 99;

export type SharedKind = "book" | "cart";

/** بيانات الكتاب التي تكفي لعرضه وإضافته إلى السلة عند المستلم */
export interface SharedBook {
  id: string;
  slug: string;
  title: string;
  author: string;
  category: string;
  price: number;
  image?: string;
}

export interface SharedItem {
  book: SharedBook;
  quantity: number;
}

export interface SharedPayload {
  v: 1;
  kind: SharedKind;
  createdAt: string;
  items: SharedItem[];
}

export interface ShareLinkParts {
  token: string | null;
  key: string | null;
}

function getSubtle(): SubtleCrypto {
  if (typeof globalThis.crypto === "undefined" || !globalThis.crypto.subtle) {
    throw new Error("متصفحك لا يدعم التشفير — افتح الموقع عبر HTTPS أو localhost.");
  }
  return globalThis.crypto.subtle;
}

function isSharedBook(value: unknown): value is SharedBook {
  if (typeof value !== "object" || value === null) return false;
  const book = value as Record<string, unknown>;
  return (
    typeof book.id === "string" &&
    typeof book.slug === "string" &&
    typeof book.title === "string" &&
    typeof book.author === "string" &&
    typeof book.category === "string" &&
    typeof book.price === "number" &&
    Number.isFinite(book.price) &&
    book.price >= 0 &&
    (book.image === undefined || typeof book.image === "string")
  );
}

/** التحقق من بنية الحمولة بعد فك التشفير قبل الوثوق بها */
export function isSharedPayload(value: unknown): value is SharedPayload {
  if (typeof value !== "object" || value === null) return false;
  const payload = value as Record<string, unknown>;

  if (payload.v !== 1) return false;
  if (payload.kind !== "book" && payload.kind !== "cart") return false;
  if (typeof payload.createdAt !== "string" || Number.isNaN(Date.parse(payload.createdAt))) {
    return false;
  }
  if (!Array.isArray(payload.items) || payload.items.length === 0 || payload.items.length > MAX_ITEMS) {
    return false;
  }

  return payload.items.every((item) => {
    if (typeof item !== "object" || item === null) return false;
    const entry = item as { book?: unknown; quantity?: unknown };
    return (
      isSharedBook(entry.book) &&
      typeof entry.quantity === "number" &&
      Number.isInteger(entry.quantity) &&
      entry.quantity >= 1 &&
      entry.quantity <= MAX_QUANTITY
    );
  });
}

function toSharedBook(book: SharedBook): SharedBook {
  return {
    id: book.id,
    slug: book.slug,
    title: book.title,
    author: book.author,
    category: book.category,
    price: book.price,
    ...(book.image ? { image: book.image } : {}),
  };
}

/** يبني حمولة موحّدة ويقصّ أي حقول إضافية غير مطلوبة */
export function makeSharedPayload(
  kind: SharedKind,
  items: Array<{ book: SharedBook; quantity: number }>,
): SharedPayload {
  const normalized: SharedItem[] = items
    .slice(0, MAX_ITEMS)
    .map(({ book, quantity }) => ({
      book: toSharedBook(book),
      quantity: Math.min(Math.max(Math.round(quantity), 1), MAX_QUANTITY),
    }))
    .filter((item) => item.book.title.trim().length > 0);

  if (normalized.length === 0) {
    throw new Error("لا توجد عناصر لمشاركتها.");
  }

  return {
    v: 1,
    kind,
    createdAt: new Date().toISOString(),
    items: normalized,
  };
}

/** يشفّر الحمولة ويعيد النص المشفّر URL-safe ومفتاحه */
export async function encryptShare(payload: SharedPayload): Promise<{ token: string; key: string }> {
  if (!isSharedPayload(payload)) {
    throw new Error("محتوى الرابط غير صالح.");
  }

  const subtle = getSubtle();
  const keyBytes = globalThis.crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES));

  const key = await subtle.importKey("raw", keyBytes, ALGORITHM, false, ["encrypt"]);
  const ciphertext = new Uint8Array(
    await subtle.encrypt(
      { name: ALGORITHM, iv },
      key,
      new TextEncoder().encode(JSON.stringify(payload)),
    ),
  );

  return {
    token: [TOKEN_PREFIX, base64UrlEncode(iv), base64UrlEncode(ciphertext)].join("."),
    key: base64UrlEncode(keyBytes),
  };
}

/** يفك تشفير رابط ويصدّق على بنية الحمولة؛ يرمي خطأً عربياً واضحاً عند الفشل */
export async function decryptShare(token: string, keyString: string): Promise<SharedPayload> {
  if (!token || !keyString) {
    throw new Error("الرابط غير مكتمل.");
  }
  if (token.length > MAX_TOKEN_LENGTH || keyString.length > MAX_KEY_LENGTH) {
    throw new Error("الرابط أطول من الحد المسموح.");
  }

  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    throw new Error("صيغة الرابط المشفّر غير معروفة.");
  }

  let iv: Uint8Array<ArrayBuffer>;
  let ciphertext: Uint8Array<ArrayBuffer>;
  let keyBytes: Uint8Array<ArrayBuffer>;
  try {
    iv = base64UrlDecode(parts[1]);
    ciphertext = base64UrlDecode(parts[2]);
    keyBytes = base64UrlDecode(keyString);
  } catch {
    throw new Error("الرابط تالف — تأكد من نسخه كاملاً.");
  }

  if (iv.byteLength !== IV_BYTES || keyBytes.byteLength !== KEY_BYTES) {
    throw new Error("الرابط تالف أو المفتاح غير مطابق.");
  }

  const subtle = getSubtle();
  const key = await subtle.importKey("raw", keyBytes, ALGORITHM, false, ["decrypt"]);

  let plain: ArrayBuffer;
  try {
    plain = await subtle.decrypt({ name: ALGORITHM, iv }, key, ciphertext);
  } catch {
    throw new Error("تعذّر فك التشفير — الرابط تالف أو المفتاح الموجود بعد # غير مطابق.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(plain));
  } catch {
    throw new Error("محتوى الرابط غير صالح.");
  }

  if (!isSharedPayload(parsed)) {
    throw new Error("محتوى الرابط غير صالح أو غير مدعوم.");
  }

  return parsed;
}

/** يبني الرابط الكامل: النص المشفّر في الاستعلام والمفتاح في الـ fragment */
export async function createShareUrl(payload: SharedPayload, origin: string): Promise<string> {
  const { token, key } = await encryptShare(payload);
  const base = origin.replace(/\/+$/, "");
  return `${base}${SHARE_PATH}?d=${encodeUrlComponent(token)}#k=${encodeUrlComponent(key)}`;
}

/** يقرأ النص المشفّر من ?d والمفتاح من #k في أي رابط */
export function parseShareLink(href: string): ShareLinkParts {
  try {
    const url = new URL(href);
    const key = new URLSearchParams(url.hash.replace(/^#/, "")).get("k");
    return { token: url.searchParams.get("d"), key };
  } catch {
    return { token: null, key: null };
  }
}
