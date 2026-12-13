/**
 * عقد المساعد المشترك بين العميل والخادم.
 * لا يستورد هذا الملف الكتالوج ولا أي سرّ، لذا يمكن استيراده في مكوّنات العميل.
 */

export const ASSISTANT_LANGUAGES = ["auto", "ar", "darija", "fr", "en"] as const;

export type AssistantLanguage = (typeof ASSISTANT_LANGUAGES)[number];

export interface AssistantTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantBook {
  id: string;
  slug: string;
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
}

export interface AssistantRequest {
  messages: AssistantTurn[];
  language: AssistantLanguage;
}

export interface AssistantSuccess {
  reply: string;
  books: AssistantBook[];
  suggestions: string[];
}

export type AssistantErrorCode =
  | "invalid_request"
  | "payload_too_large"
  | "rate_limited"
  | "not_configured"
  | "forbidden"
  | "unsupported_media"
  | "upstream_error";

export interface AssistantErrorBody {
  error: string;
  code: AssistantErrorCode;
}

export function isAssistantLanguage(value: unknown): value is AssistantLanguage {
  return typeof value === "string" && (ASSISTANT_LANGUAGES as readonly string[]).includes(value);
}

/** حدث يفتح المساعد من أي مكان في الموقع (صفحة المكتبة الفارغة مثلاً) */
export const OPEN_ASSISTANT_EVENT = "taif:open-assistant";
