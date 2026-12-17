import { storeConfig } from "@/config/store";
import { getCatalogBook } from "@/lib/catalog";
import {
  isAssistantLanguage,
  type AssistantBook,
  type AssistantErrorCode,
  type AssistantLanguage,
  type AssistantSuccess,
  type AssistantTurn,
} from "@/lib/ai/contract";
import { ProviderRequestError } from "@/lib/ai/errors";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { createAssistantProvider } from "@/lib/ai/provider";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY_BYTES = 48_000;
const MAX_MESSAGES = 10;
const MAX_USER_CHARS = 2_000;
const MAX_ASSISTANT_CHARS = 3_000;
const MAX_TOTAL_CHARS = 16_000;
const MAX_BOOKS = 4;
const MAX_SUGGESTIONS = 3;

const RATE_WINDOW_MS = 10 * 60 * 1_000;
const RATE_LIMIT = 20;
const RATE_BUCKETS = new Map<string, { count: number; resetAt: number }>();

function fail(
  status: number,
  code: AssistantErrorCode,
  error: string,
  headers?: Record<string, string>,
): Response {
  return Response.json(
    { error, code },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...headers,
      },
    },
  );
}

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown";
  return ip.slice(0, 80);
}

/** حدّ بسيط في الذاكرة — حماية أساسية من الإساءة، وليس بديلاً عن WAF على الإنتاج */
function consumeRateLimit(key: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();

  if (RATE_BUCKETS.size > 4_000) {
    for (const [bucketKey, bucket] of RATE_BUCKETS) {
      if (bucket.resetAt <= now) RATE_BUCKETS.delete(bucketKey);
    }
    if (RATE_BUCKETS.size > 4_000) RATE_BUCKETS.clear();
  }

  const bucket = RATE_BUCKETS.get(key);
  if (!bucket || bucket.resetAt <= now) {
    RATE_BUCKETS.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfter: Math.ceil(RATE_WINDOW_MS / 1_000) };
  }

  if (bucket.count >= RATE_LIMIT) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1_000)) };
  }

  bucket.count += 1;
  return { allowed: true, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1_000)) };
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const originHost = new URL(origin).host;
    const allowedHosts = new Set<string>();
    try {
      allowedHosts.add(new URL(request.url).host);
    } catch {
      // ignore malformed request URL
    }
    // خلف الوكيل (Netlify/CDN) قد يختلف مضيف request.url عن المضيف العلني
    const forwardedHost = request.headers.get("x-forwarded-host");
    const host = forwardedHost?.split(",")[0]?.trim() || request.headers.get("host")?.trim();
    if (host) allowedHosts.add(host);
    allowedHosts.add(new URL(storeConfig.siteUrl).host);
    return allowedHosts.has(originHost);
  } catch {
    return false;
  }
}

interface ParsedMessages {
  messages: AssistantTurn[];
  language: AssistantLanguage;
}

function parseMessages(value: unknown, languageValue: unknown): ParsedMessages | null {
  if (!Array.isArray(value) || value.length === 0) return null;

  const messages: AssistantTurn[] = [];

  for (const item of value) {
    if (typeof item !== "object" || item === null) return null;
    const message = item as Record<string, unknown>;
    if (message.role !== "user" && message.role !== "assistant") return null;
    if (typeof message.content !== "string") return null;

    const raw = message.content.trim();
    if (raw.length === 0) return null;

    // ردود المساعد أطول من رسائل المستخدم — لكل دور حدّه الخاص
    const limit = message.role === "user" ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS;
    messages.push({ role: message.role, content: raw.slice(0, limit) });
  }

  const recent = messages.slice(-MAX_MESSAGES);
  if (recent.length === 0 || recent[recent.length - 1].role !== "user") return null;

  // نحافظ على أحدث الرسائل فقط إذا تجاوز التاريخ الحد الكلي بدل رفض الطلب كله
  let totalChars = 0;
  const kept: AssistantTurn[] = [];
  for (let index = recent.length - 1; index >= 0; index -= 1) {
    const turn = recent[index];
    if (totalChars + turn.content.length > MAX_TOTAL_CHARS) break;
    totalChars += turn.content.length;
    kept.unshift(turn);
  }
  if (kept.length === 0 || kept[kept.length - 1].role !== "user") return null;

  return {
    messages: kept,
    language: isAssistantLanguage(languageValue) ? languageValue : "auto",
  };
}

interface ModelOutput {
  reply: string;
  bookIds: string[];
  suggestions: string[];
}

function stripCodeFence(value: string): string {
  return value
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function parseModelOutput(raw: string): ModelOutput | null {
  const cleaned = stripCodeFence(raw);
  if (!cleaned) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        parsed = JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        parsed = null;
      }
    }
  }

  // بعض المزوّدات تتجاهل وضع JSON وتعيد نصاً عادياً — نعرضه كرد نصي
  // بدل إفشال المحادثة، مع إبقاء بطاقات الكتب فارغة (لا بيانات مخترعة).
  if (parsed === null || typeof parsed !== "object") {
    if (cleaned.startsWith("{") || cleaned.startsWith("[")) return null;
    const plain = cleaned
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .trim()
      .slice(0, 2_000);
    return plain ? { reply: plain, bookIds: [], suggestions: [] } : null;
  }
  const payload = parsed as Record<string, unknown>;

  if (typeof payload.reply !== "string") return null;
  const reply = payload.reply
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, 2_000);
  if (!reply) return null;

  const bookIds = Array.isArray(payload.bookIds)
    ? payload.bookIds
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.trim())
        .slice(0, 20)
    : [];

  const suggestions = Array.isArray(payload.suggestions)
    ? payload.suggestions
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0 && item.length <= 80)
        .slice(0, MAX_SUGGESTIONS)
    : [];

  return { reply, bookIds, suggestions };
}

/** يحوّل معرّفات النموذج إلى بطاقات من الكتالوج الموثوق فقط */
function resolveBooks(bookIds: string[]): AssistantBook[] {
  const result: AssistantBook[] = [];
  const seen = new Set<string>();

  for (const id of bookIds) {
    if (seen.has(id)) continue;
    const book = getCatalogBook(id);
    if (!book) continue;
    seen.add(id);
    result.push({
      id: book.id,
      slug: book.slug,
      path: book.path,
      title: book.title,
      author: book.author,
      category: book.category,
      categoryName: book.categoryName,
      price: book.price,
      ...(book.oldPrice ? { oldPrice: book.oldPrice } : {}),
      ...(book.image ? { image: book.image } : {}),
      available: book.available,
      rating: book.rating,
    });
    if (result.length >= MAX_BOOKS) break;
  }

  return result;
}

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) {
    return fail(403, "forbidden", "طلب غير مسموح من هذا المصدر.");
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return fail(415, "unsupported_media", "نوع المحتوى غير مدعوم.");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return fail(413, "payload_too_large", "الطلب أكبر من الحد المسموح.");
  }

  const rate = consumeRateLimit(getClientKey(request));
  if (!rate.allowed) {
    return fail(429, "rate_limited", "عدد كبير من الرسائل. يُرجى المحاولة بعد قليل.", {
      "Retry-After": String(rate.retryAfter),
    });
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return fail(400, "invalid_request", "تعذّر قراءة الطلب.");
  }

  if (rawBody.length > MAX_BODY_BYTES) {
    return fail(413, "payload_too_large", "الطلب أكبر من الحد المسموح.");
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return fail(400, "invalid_request", "صيغة الطلب غير صالحة.");
  }

  if (typeof body !== "object" || body === null) {
    return fail(400, "invalid_request", "صيغة الطلب غير صالحة.");
  }

  const payload = body as Record<string, unknown>;
  const parsed = parseMessages(payload.messages, payload.language);
  if (!parsed) {
    return fail(400, "invalid_request", "الرسائل غير صالحة.");
  }

  const provider = createAssistantProvider();
  if (!provider) {
    return fail(503, "not_configured", "خدمة المساعد غير مفعّلة حالياً.");
  }

  let modelText: string;
  try {
    modelText = await provider.complete({
      system: buildSystemPrompt(parsed.language),
      messages: parsed.messages,
      signal: request.signal,
    });
  } catch (error) {
    console.error(
      "[assistant] provider error",
      error instanceof ProviderRequestError ? error.status : error,
    );
    return fail(502, "upstream_error", "تعذّر الحصول على رد من المساعد الآن.");
  }

  const output = parseModelOutput(modelText);
  if (!output) {
    console.error("[assistant] model returned invalid JSON");
    return fail(502, "upstream_error", "تعذّر فهم رد المساعد. حاول مرة أخرى.");
  }

  const response: AssistantSuccess = {
    reply: output.reply,
    books: resolveBooks(output.bookIds),
    suggestions: output.suggestions,
  };

  return Response.json(response, {
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
