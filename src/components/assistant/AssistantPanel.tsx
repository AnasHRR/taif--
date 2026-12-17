"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowUp,
  Bot,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  ASSISTANT_LANGUAGES,
  isAssistantLanguage,
  type AssistantBook,
  type AssistantErrorBody,
  type AssistantErrorCode,
  type AssistantLanguage,
  type AssistantSuccess,
  type AssistantTurn,
} from "@/lib/ai/contract";
import {
  getAssistantDictionary,
  getAssistantErrorMessage,
} from "@/lib/assistant-i18n";
import { cx } from "@/lib/utils";
import AssistantBookCard from "@/components/assistant/AssistantBookCard";

interface AssistantPanelProps {
  open: boolean;
  onClose: () => void;
}

interface ChatMessage extends AssistantTurn {
  id: string;
  books?: AssistantBook[];
  suggestions?: string[];
}

interface ChatError {
  code: AssistantErrorCode | "network";
  message: string;
}

const GREETING_ID = "assistant-greeting";
/** مفتاح حفظ المحادثة في المتصفح — تبقى بعد إغلاق الصفحة أو إعادة التحميل */
const STORAGE_KEY = "taif-assistant-v1";
const MAX_STORED_MESSAGES = 30;
const TYPING_TICK_MS = 16;

let messageCounter = 0;
function nextMessageId(): string {
  messageCounter += 1;
  return `m-${Date.now().toString(36)}-${messageCounter}`;
}

function makeGreeting(language: AssistantLanguage): ChatMessage {
  const dictionary = getAssistantDictionary(language);
  return {
    id: GREETING_ID,
    role: "assistant",
    content: dictionary.welcome,
    suggestions: dictionary.suggestions,
  };
}

/** نستبعد رسالة الترحيب المحلية من التاريخ المُرسَل إلى الخادم */
function toTurns(messages: ChatMessage[]): AssistantTurn[] {
  return messages
    .filter((message) => message.id !== GREETING_ID)
    .map(({ role, content }) => ({ role, content }))
    .slice(-10);
}

function isAssistantBook(value: unknown): value is AssistantBook {
  if (typeof value !== "object" || value === null) return false;
  const book = value as Record<string, unknown>;
  return (
    typeof book.id === "string" &&
    typeof book.slug === "string" &&
    typeof book.path === "string" &&
    book.path.startsWith("/") &&
    !book.path.startsWith("//") &&
    typeof book.title === "string" &&
    typeof book.author === "string" &&
    typeof book.category === "string" &&
    typeof book.categoryName === "string" &&
    typeof book.price === "number" &&
    typeof book.available === "boolean" &&
    typeof book.rating === "number"
  );
}

function sanitizeMessage(value: unknown): ChatMessage | null {
  if (typeof value !== "object" || value === null) return null;
  const raw = value as Record<string, unknown>;
  if (raw.role !== "user" && raw.role !== "assistant") return null;
  if (typeof raw.content !== "string" || raw.content.trim().length === 0) return null;

  const message: ChatMessage = {
    id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 80) : nextMessageId(),
    role: raw.role,
    content: raw.content.slice(0, 2_000),
  };

  if (message.role === "assistant") {
    if (Array.isArray(raw.books)) {
      const books = raw.books.filter(isAssistantBook).slice(0, 4);
      if (books.length > 0) message.books = books;
    }
    if (Array.isArray(raw.suggestions)) {
      const suggestions = raw.suggestions
        .filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0 && item.length <= 80,
        )
        .slice(0, 3);
      if (suggestions.length > 0) message.suggestions = suggestions;
    }
  }

  return message;
}

function loadStoredConversation(): {
  language: AssistantLanguage;
  messages: ChatMessage[];
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const language = isAssistantLanguage(record.language) ? record.language : "auto";
    const list = Array.isArray(record.messages) ? record.messages : [];
    const messages = list
      .map(sanitizeMessage)
      .filter((message): message is ChatMessage => message !== null)
      .slice(-MAX_STORED_MESSAGES);
    if (!messages.some((message) => message.role === "user")) return null;
    return { language, messages };
  } catch {
    return null;
  }
}

const LANGUAGE_OPTIONS: Record<AssistantLanguage, string> = {
  auto: "تلقائي / Auto",
  ar: "العربية",
  darija: "الدارجة",
  fr: "Français",
  en: "English",
};

/** مساعد طيف — محادثة محفوظة محلياً مع حركة كتابة للردود واقتراحات من الكتالوج الحقيقي */
export default function AssistantPanel({ open, onClose }: AssistantPanelProps) {
  const [restored] = useState(loadStoredConversation);
  const [messages, setMessages] = useState<ChatMessage[]>(
    () => restored?.messages ?? [makeGreeting("auto")],
  );
  const [language, setLanguage] = useState<AssistantLanguage>(
    () => restored?.language ?? "auto",
  );
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  // حركة الكتابة: نكشف نص آخر رد مساعد تدريجياً
  const [typingId, setTypingId] = useState<string | null>(null);
  const [visibleChars, setVisibleChars] = useState(0);

  const dict = getAssistantDictionary(language);
  const titleId = "assistant-dialog-title";

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const typingMessage = typingId
    ? messages.find((message) => message.id === typingId)
    : undefined;
  const typingText = typingMessage?.content ?? "";
  const isTyping = Boolean(typingMessage);

  useEffect(() => {
    // إعادة الضبط ضرورية: React يعيد تشغيل الآثار مرتين في وضع التطوير
    // (Strict Mode)، وبدونها يبقى mountedRef=false فتضيع كل الردود.
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort("cancelled");
    };
  }, []);

  // حفظ المحادثة محلياً — يستطيع الزائر متابعة محادثته في زيارة قادمة
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          language,
          messages: messages.slice(-MAX_STORED_MESSAGES),
        }),
      );
    } catch {
      // التخزين قد يكون معطلاً في المتصفح — نكمل بدون حفظ
    }
  }, [messages, language]);

  // تغيير اللغة يحدّث الترحيب فقط طالما لم تبدأ محادثة فعلية
  useEffect(() => {
    setError(null);
    setMessages((previous) =>
      previous.some((message) => message.role === "user")
        ? previous
        : [makeGreeting(language)],
    );
  }, [language]);

  const finishTyping = useCallback(() => {
    setTypingId(null);
  }, []);

  // كشف نص الرد المساعد حرفاً بحرف (يحترم تفضيل تقليل الحركة)
  useEffect(() => {
    if (!typingId || !typingText) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setTypingId(null);
      return;
    }

    const total = typingText.length;
    const step = total > 600 ? 3 : total > 300 ? 2 : 1;
    let shown = 0;

    const timer = window.setInterval(() => {
      shown = Math.min(total, shown + step);
      setVisibleChars(shown);
      if (shown >= total) {
        window.clearInterval(timer);
        setTypingId(null);
      }
    }, TYPING_TICK_MS);

    return () => window.clearInterval(timer);
  }, [typingId, typingText]);

  // فتح اللوحة: تركيز، Escape، وقفل تمرير الجوال
  useEffect(() => {
    if (!open) return;

    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 120);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    const isMobile = window.matchMedia("(max-width: 639px)").matches;
    const previousOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = "hidden";

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      if (isMobile) document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  // تمرير تلقائي إلى آخر رسالة
  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, pending, error, open]);

  // ضبط ارتفاع حقل الكتابة
  useEffect(() => {
    const field = inputRef.current;
    if (!field) return;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 112)}px`;
  }, [input]);

  // حبس التركيز داخل الحوار
  const trapFocus = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea, select, input, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const requestReply = useCallback(
    async (history: AssistantTurn[], requestLanguage: AssistantLanguage) => {
      setPending(true);
      setError(null);

      abortRef.current?.abort("cancelled");
      const controller = new AbortController();
      abortRef.current = controller;
      const timeout = window.setTimeout(() => controller.abort(), 32_000);

      try {
        const response = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history.slice(-10), language: requestLanguage }),
          signal: controller.signal,
        });

        const data = (await response.json().catch(() => null)) as
          | AssistantSuccess
          | AssistantErrorBody
          | null;

        if (!mountedRef.current) return;

        if (!response.ok || !data || !("reply" in data)) {
          const code =
            data && "code" in data ? data.code : ("upstream_error" as AssistantErrorCode);
          setError({
            code,
            message: getAssistantErrorMessage(requestLanguage, code),
          });
          return;
        }

        const assistantMessage: ChatMessage = {
          id: nextMessageId(),
          role: "assistant",
          content: data.reply,
          books: Array.isArray(data.books) ? data.books : [],
          suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
        };

        setVisibleChars(0);
        setTypingId(assistantMessage.id);
        setMessages((previous) => [...previous, assistantMessage]);
      } catch {
        if (!mountedRef.current) return;
        if (controller.signal.aborted && controller.signal.reason === "cancelled") return;
        setError({
          code: "network",
          message: getAssistantErrorMessage(requestLanguage, "network"),
        });
      } finally {
        window.clearTimeout(timeout);
        if (abortRef.current === controller) {
          abortRef.current = null;
          if (mountedRef.current) setPending(false);
        }
      }
    },
    [],
  );

  const send = (rawText?: string) => {
    const content = (rawText ?? input).trim();
    if (!content || pending) return;
    if (content.length > 1_000) {
      setError({
        code: "payload_too_large",
        message: getAssistantErrorMessage(language, "payload_too_large"),
      });
      return;
    }

    // إكمال أي رد ما زال يُكتب قبل بدء رسالة جديدة
    finishTyping();

    const userMessage: ChatMessage = {
      id: nextMessageId(),
      role: "user",
      content,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    void requestReply(toTurns(nextMessages), language);
  };

  const retry = () => {
    if (pending) return;
    finishTyping();
    const lastUserIndex = messages.map((message) => message.role).lastIndexOf("user");
    if (lastUserIndex === -1) {
      setError(null);
      return;
    }
    void requestReply(toTurns(messages.slice(0, lastUserIndex + 1)), language);
  };

  const clearChat = () => {
    abortRef.current?.abort("cancelled");
    finishTyping();
    setMessages([makeGreeting(language)]);
    setInput("");
    setError(null);
    setPending(false);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };

  return (
    <div
      className={cx(
        "pointer-events-none fixed inset-0 z-[75]",
        open ? "" : "hidden",
      )}
      aria-hidden={!open}
      inert={!open}
    >
      <div
        id="taif-assistant"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={trapFocus}
        className="pointer-events-auto flex h-[100dvh] w-full flex-col overflow-hidden bg-page shadow-luxe sm:absolute sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[38rem] sm:w-[26rem] sm:rounded-3xl sm:border sm:border-gold/25"
      >
        {/* الترويسة */}
        <header className="relative shrink-0 overflow-hidden bg-primary px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] text-cream">
          <div aria-hidden="true" className="stars-pattern absolute inset-0 opacity-60" />
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-12 size-40 rounded-full bg-gold/15 blur-3xl"
          />
          <div className="relative flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-primary shadow-gold">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="font-display text-base font-black leading-tight">
                {dict.title}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-cream/60">
                <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
                {dict.online}
                <span className="mx-1 text-cream/25">·</span>
                {dict.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-8 shrink-0 place-items-center rounded-full text-cream/70 transition-colors hover:bg-white/10 hover:text-cream"
              aria-label={dict.close}
            >
              <X className="size-4.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative mt-3 flex items-center gap-2">
            <label className="sr-only" htmlFor="assistant-language">
              {dict.languageLabel}
            </label>
            <select
              id="assistant-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value as AssistantLanguage)}
              disabled={pending}
              className="min-w-0 flex-1 rounded-full border border-cream/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-cream outline-none transition-colors hover:border-gold/60 focus:border-gold disabled:opacity-60"
            >
              {ASSISTANT_LANGUAGES.map((value) => (
                <option key={value} value={value} className="bg-primary text-cream">
                  {LANGUAGE_OPTIONS[value]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={clearChat}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-3 py-1.5 text-[11px] font-bold text-cream/75 transition-colors hover:border-gold/60 hover:text-gold-light"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {dict.clear}
            </button>
          </div>
        </header>

        {/* المحادثة */}
        <div
          className="flex-1 space-y-3 overflow-y-auto bg-page px-3.5 py-4"
          aria-live="polite"
          aria-relevant="additions"
          aria-busy={pending || isTyping}
        >
          {messages.map((message, index) => {
            const isUser = message.role === "user";
            const isLatest = index === messages.length - 1;
            const isStreaming = !isUser && message.id === typingId;
            const shownContent = isStreaming
              ? message.content.slice(0, visibleChars)
              : message.content;
            const showExtras = !isStreaming;

            return (
              <div key={message.id} className={cx("flex", isUser ? "justify-end" : "justify-start")}>
                <div className={cx("max-w-[92%]", isUser ? "items-end" : "items-start")}>
                  <div
                    dir="auto"
                    onClick={isStreaming ? finishTyping : undefined}
                    className={cx(
                      "whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13px] leading-7 shadow-card",
                      isUser
                        ? "rounded-ee-md bg-primary text-cream"
                        : "rounded-ss-md border border-line bg-surface text-ink",
                      isStreaming && "cursor-pointer",
                    )}
                  >
                    {shownContent}
                    {isStreaming ? (
                      <span
                        aria-hidden="true"
                        className="ms-0.5 inline-block h-3.5 w-[2px] animate-pulse rounded-full bg-gold align-middle"
                      />
                    ) : null}
                  </div>

                  {showExtras && message.books && message.books.length > 0 ? (
                    <div className="mt-2 space-y-2">
                      {message.books.map((book) => (
                        <AssistantBookCard
                          key={book.id}
                          book={book}
                          labels={{
                            add: dict.addToLibrary,
                            saved: dict.inLibrary,
                            details: dict.details,
                            available: dict.available,
                            unavailable: dict.unavailable,
                          }}
                        />
                      ))}
                    </div>
                  ) : null}

                  {showExtras && !isUser && isLatest && message.suggestions && message.suggestions.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          disabled={pending}
                          onClick={() => send(suggestion)}
                          className="rounded-full border border-secondary/20 bg-secondary/5 px-2.5 py-1.5 text-[10.5px] font-bold text-accent transition-colors hover:border-gold hover:bg-gold/10 disabled:opacity-50"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}

          {pending ? (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl rounded-ss-md border border-line bg-surface px-3.5 py-2.5 shadow-card">
                <span className="flex items-center gap-1" aria-hidden="true">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-1.5 animate-bounce rounded-full bg-gold"
                      style={{ animationDelay: `${dot * 0.14}s` }}
                    />
                  ))}
                </span>
                <span className="text-[11px] font-bold text-mist">{dict.typing}</span>
              </div>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-rose-700"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-bold leading-6">{error.message}</p>
                <button
                  type="button"
                  onClick={retry}
                  disabled={pending}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[10px] font-extrabold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  {dict.retry}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                className="grid size-6 shrink-0 place-items-center rounded-full text-rose-500 transition-colors hover:bg-rose-100"
                aria-label={dict.close}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <div ref={endRef} />
        </div>

        {/* الإدخال */}
        <form
          onSubmit={submit}
          className="shrink-0 border-t border-line bg-surface px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-page p-1.5 transition-colors focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/30">
            <label className="sr-only" htmlFor="assistant-input">
              {dict.placeholder}
            </label>
            <textarea
              id="assistant-input"
              ref={inputRef}
              rows={1}
              dir="auto"
              value={input}
              maxLength={1_000}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              placeholder={dict.placeholder}
              className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[13px] leading-6 text-ink outline-none placeholder:text-mist/70"
            />
            <button
              type="submit"
              disabled={pending || input.trim().length === 0}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-cream shadow-card transition-all duration-300 hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={dict.send}
            >
              <ArrowUp className="size-4.5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-2 text-center text-[9.5px] leading-4 text-mist">{dict.privacy}</p>
        </form>
      </div>
    </div>
  );
}
