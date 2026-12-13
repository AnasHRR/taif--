"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Bot } from "lucide-react";
import { OPEN_ASSISTANT_EVENT } from "@/lib/ai/contract";
import { cx } from "@/lib/utils";

const AssistantPanel = dynamic(() => import("@/components/assistant/AssistantPanel"), {
  ssr: false,
});

/**
 * زر المساعد العائم — لا يُحمَّل كود المحادثة إلا عند أول فتح،
 * ويبقى الـ panel مركّباً بعد ذلك حتى لا تضيع المحادثة أثناء الجلسة.
 */
export default function AssistantWidget() {
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  const close = useCallback(() => setOpen(false), []);

  const openAssistant = useCallback(() => {
    setLoaded(true);
    setOpen(true);
  }, []);

  useEffect(() => {
    const handler = () => openAssistant();
    window.addEventListener(OPEN_ASSISTANT_EVENT, handler);
    return () => window.removeEventListener(OPEN_ASSISTANT_EVENT, handler);
  }, [openAssistant]);

  return (
    <>
      {loaded ? <AssistantPanel open={open} onClose={close} /> : null}

      <button
        type="button"
        onClick={openAssistant}
        aria-expanded={open}
        aria-controls={loaded ? "taif-assistant" : undefined}
        aria-haspopup="dialog"
        className={cx(
          "group fixed bottom-5 right-5 z-[60] outline-none",
          open && "hidden",
        )}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-ping rounded-full bg-gold/35 [animation-duration:3.2s]"
        />
        <span className="relative grid size-14 place-items-center rounded-full bg-gradient-to-br from-gold-light via-gold to-gold-deep text-primary shadow-gold ring-1 ring-gold-light/60 transition-transform duration-300 group-hover:scale-110 group-active:scale-95">
          <Bot className="size-6" aria-hidden="true" />
        </span>
        <span className="pointer-events-none absolute bottom-1/2 right-full me-3 translate-y-1/2 whitespace-nowrap rounded-full border border-gold/30 bg-primary px-4 py-2 text-xs font-extrabold text-cream opacity-0 shadow-luxe transition-all duration-300 group-hover:-translate-x-1 group-hover:opacity-100 rtl:group-hover:translate-x-1">
          <span className="inline-flex items-center gap-1.5">
            <Bot className="size-3.5 text-gold" aria-hidden="true" />
            اسأل مساعد طيف
          </span>
        </span>
        <span className="sr-only">فتح مساعد طيف الذكي</span>
      </button>
    </>
  );
}
