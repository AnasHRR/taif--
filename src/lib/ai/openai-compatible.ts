import type { AssistantTurn } from "@/lib/ai/contract";
import { ProviderRequestError } from "@/lib/ai/errors";
import type { AssistantProvider, ProviderInput } from "@/lib/ai/provider";

interface OpenAICompatibleConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  jsonMode: boolean;
}

interface ChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
}

const REQUEST_TIMEOUT_MS = 25_000;

/** يستخرج النص من أشكال الردود المختلفة التي تستخدمها المزوّدات المتوافقة */
function extractContent(payload: ChatCompletionResponse): string {
  const content = payload.choices?.[0]?.message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (typeof part === "object" && part !== null) {
          const text = (part as { text?: unknown }).text;
          if (typeof text === "string") return text;
        }
        return "";
      })
      .join("");
  }
  return "";
}

export function createOpenAICompatibleProvider(
  config: OpenAICompatibleConfig,
): AssistantProvider {
  const base = config.baseUrl.replace(/\/+$/, "");
  const endpoint = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;

  const send = async (
    input: ProviderInput,
    withJsonMode: boolean,
  ): Promise<{ status: number; ok: boolean; payload: ChatCompletionResponse | null; failureText: string }> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const onAbort = () => controller.abort();
    input.signal?.addEventListener("abort", onAbort, { once: true });

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: "system", content: input.system },
            ...input.messages.map((message) => ({
              role: message.role,
              content: message.content,
            })),
          ],
          temperature: 0.4,
          max_tokens: 800,
          stream: false,
          ...(withJsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!response.ok) {
        const failureText = await response.text().catch(() => "");
        return { status: response.status, ok: false, payload: null, failureText };
      }

      try {
        const payload = (await response.json()) as ChatCompletionResponse;
        return { status: response.status, ok: true, payload, failureText: "" };
      } catch {
        return { status: response.status, ok: false, payload: null, failureText: "invalid JSON" };
      }
    } finally {
      clearTimeout(timer);
      input.signal?.removeEventListener("abort", onAbort);
    }
  };

  return {
    name: `openai-compatible:${config.model}`,
    async complete(input) {
      let result = await send(input, config.jsonMode);

      // بعض المزوّدات المتوافقة لا تدعم response_format — نعيد المحاولة مرة
      // واحدة بدونه بدل إفشال التجربة كلها.
      if (
        config.jsonMode &&
        !result.ok &&
        (result.status === 400 || result.status === 422) &&
        result.failureText.toLowerCase().includes("response_format")
      ) {
        result = await send(input, false);
      }

      if (!result.ok) {
        console.error(
          "[assistant] provider request failed",
          result.status,
          result.failureText.slice(0, 500),
        );
        throw new ProviderRequestError(
          "AI provider returned an error",
          result.status,
        );
      }

      const content = extractContent(result.payload ?? {}).trim();
      if (!content) {
        throw new ProviderRequestError("AI provider returned an empty response");
      }
      return content;
    },
  };
}
