"use client";

import { useId, useRef, useState } from "react";
import { Check, Copy, Link2, Loader2, Lock, MessageCircle, TriangleAlert } from "lucide-react";
import {
  createShareUrl,
  makeSharedPayload,
  type SharedBook,
  type SharedKind,
} from "@/lib/secure-share";
import { cx } from "@/lib/utils";

interface SecureShareButtonProps {
  kind: SharedKind;
  items: Array<{ book: SharedBook; quantity: number }>;
  label: string;
  /** سطر تعريفي يُذيَّل قبل الرابط عند المشاركة عبر واتساب */
  whatsappIntro?: string;
  className?: string;
}

type ShareStatus = "idle" | "working" | "ready" | "error";

/**
 * زر «مشاركة برابط مشفّر» — يشفّر الكتاب أو السلة محلياً (AES-256-GCM)
 * ويعرض رابطاً جاهزاً للنسخ أو الإرسال عبر واتساب.
 */
export default function SecureShareButton({
  kind,
  items,
  label,
  whatsappIntro,
  className,
}: SecureShareButtonProps) {
  const fieldId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ShareStatus>("idle");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    setOpen(true);
    setError("");
    setCopied(false);
    setStatus("working");
    try {
      const payload = makeSharedPayload(kind, items);
      setUrl(await createShareUrl(payload, window.location.origin));
      setStatus("ready");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذّر إنشاء الرابط المشفّر.");
      setStatus("error");
    }
  };

  const handleClick = () => {
    if (open) {
      setOpen(false);
      return;
    }
    void generate();
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // متصفحات/سياقات قديمة تمنع واجهة الحافظة — حدّد النص ليُنسخ يدوياً
      fieldRef.current?.focus();
      fieldRef.current?.select();
    }
  };

  const whatsappText = `${whatsappIntro ? `${whatsappIntro}\n\n` : ""}${url}`;

  return (
    <div className={cx("w-full", className)}>
      <button
        type="button"
        onClick={handleClick}
        aria-expanded={open}
        className="inline-flex items-center gap-2.5 rounded-full border-2 border-gold/50 bg-gold/10 px-6 py-3 text-sm font-extrabold text-gold-deep transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-primary hover:shadow-gold"
      >
        <Lock className="size-4" aria-hidden="true" />
        {label}
      </button>

      {open ? (
        <div
          role="region"
          aria-label="الرابط المشفّر"
          className="mt-3 w-full max-w-xl rounded-2xl border border-gold/30 bg-gold/5 p-4"
        >
          {status === "working" ? (
            <p className="flex items-center gap-2 text-xs font-bold text-gold-deep">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              جارٍ تشفير المحتوى وإنشاء الرابط…
            </p>
          ) : null}

          {status === "error" ? (
            <p role="alert" className="flex items-start gap-2 text-xs font-bold leading-5 text-rose-600">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}

          {status === "ready" ? (
            <div className="grid gap-3">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor={fieldId}
                  className="flex items-center gap-1.5 text-xs font-extrabold text-heading"
                >
                  <Link2 className="size-3.5 text-gold-deep" aria-hidden="true" />
                  الرابط المشفّر جاهز — انسخه كاملاً
                </label>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                  AES-256
                </span>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                <textarea
                  id={fieldId}
                  ref={fieldRef}
                  readOnly
                  rows={2}
                  value={url}
                  dir="ltr"
                  onFocus={(event) => event.currentTarget.select()}
                  className="w-full flex-1 resize-none break-all rounded-xl border border-line-strong bg-surface px-3 py-2 font-mono text-[11px] leading-5 text-ink/80 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
                />
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-cream transition-colors hover:bg-secondary"
                >
                  {copied ? (
                    <Check className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" aria-hidden="true" />
                  )}
                  {copied ? "تم النسخ" : "نسخ"}
                </button>
              </div>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-2 rounded-full border border-[#25d366]/50 px-4 py-2 text-xs font-extrabold text-[#128050] transition-colors hover:bg-[#25d366] hover:text-white"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                مشاركة عبر واتساب
              </a>

              <p className="text-[11px] leading-5 text-mist">
                يُشفَّر المحتوى بمفتاح يبقى في الجزء{" "}
                <span dir="ltr" className="font-mono">
                  #k
                </span>{" "}
                من العنوان ولا يُرسل إلى أي خادم. من يملك الرابط كاملاً يستطيع فتحه، لذا شاركه
                مع من تثق به فقط.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
