"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link2 } from "lucide-react";
import { cx } from "@/lib/utils";

interface CopyBookLinkButtonProps {
  /** مسار الكتاب الآمن `/library/<token>` */
  path: string;
  className?: string;
}

type CopyStatus = "idle" | "copied" | "failed";

/** نسخ احتياطي للمتصفحات/السياقات التي تمنع Clipboard API (HTTP، متصفح قديم) */
function legacyCopy(value: string): boolean {
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "0";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(field);
  return ok;
}

/**
 * زر مشاركة الكتاب: ينسخ الرابط الدائم `/library/<token>` كاملاً.
 * يُبنى الرابط من `window.location.origin` وقت الضغط، لذا يعمل كما هو
 * على localhost وعلى نطاق الإنتاج دون أي إعداد.
 */
export default function CopyBookLinkButton({ path, className }: CopyBookLinkButtonProps) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const url = `${window.location.origin}${path}`;

    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      copied = legacyCopy(url);
    }

    if (!copied) {
      window.prompt("انسخ رابط الكتاب:", url);
    }

    window.clearTimeout(timer.current);
    setStatus(copied ? "copied" : "failed");
    timer.current = window.setTimeout(() => setStatus("idle"), 2600);
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className={cx(
        "inline-flex items-center gap-2.5 rounded-full border-2 px-6 py-3 text-sm font-extrabold transition-all duration-300 hover:-translate-y-0.5",
        status === "copied"
          ? "border-emerald-500/60 bg-emerald-50 text-emerald-700"
          : "border-line-strong bg-surface text-heading hover:border-gold/70 hover:bg-gold/10",
        className,
      )}
    >
      {status === "copied" ? (
        <Check className="size-4.5" aria-hidden="true" />
      ) : (
        <Link2 className="size-4.5" aria-hidden="true" />
      )}
      <span aria-live="polite">
        {status === "copied" ? "تم نسخ الرابط" : "نسخ رابط الكتاب"}
      </span>
    </button>
  );
}
