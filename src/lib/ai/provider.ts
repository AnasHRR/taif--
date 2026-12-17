import type { AssistantTurn } from "@/lib/ai/contract";
import { createOpenAICompatibleProvider } from "@/lib/ai/openai-compatible";

export interface ProviderInput {
  system: string;
  messages: AssistantTurn[];
  signal?: AbortSignal;
}

export interface AssistantProvider {
  readonly name: string;
  /** يعيد نص الرد الخام من المزوّد — التحقق والتحليل مسؤولية المسار */
  complete(input: ProviderInput): Promise<string>;
}

/**
 * مصنع المزوّد — نقطة التبديل الوحيدة.
 *
 * البنية الحالية متوافقة مع أي مزوّد يدعم OpenAI Chat Completions
 * (OpenAI، BytePlus ModelArk، OpenRouter، Groq…). لإضافة مزوّد آخر
 * بواجهة مختلفة، أنشئ وحدة تنفّذ AssistantProvider وأضفها هنا فقط.
 */
export function createAssistantProvider(): AssistantProvider | null {
  const providerName = (process.env.AI_PROVIDER ?? "openai-compatible").trim().toLowerCase();

  if (providerName !== "openai-compatible") {
    console.error(`[assistant] Unknown AI_PROVIDER "${providerName}"`);
    return null;
  }

  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      "[assistant] AI_API_KEY is not set — add AI_API_KEY (and AI_BASE_URL / AI_MODEL if needed) to the server environment.",
    );
    return null;
  }

  return createOpenAICompatibleProvider({
    apiKey,
    baseUrl: process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1",
    model: process.env.AI_MODEL?.trim() || "gpt-4o-mini",
    jsonMode: process.env.AI_JSON_MODE?.trim().toLowerCase() !== "off",
  });
}
