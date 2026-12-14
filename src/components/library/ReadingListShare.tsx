"use client";

import { useId, useRef, useState } from "react";
import { Check, Copy, Link2, MessageCircle, Share2, ShieldCheck, X } from "lucide-react";
import { encodeReadingList, type LibraryEntry } from "@/lib/library";

interface ReadingListShareProps {
  entries: LibraryEntry[];
}

/** مشاركة قائمة القراءة برابط يفتح نسخة قابلة للاستيراد في /my-library */
export default function ReadingListShare({ entries }: ReadingListShareProps) {
  const fieldId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const buildUrl = () => {
    try {
      const encoded = encodeReadingList(entries);
      return `${window.location.origin}/my-library?list=${encodeURIComponent(encoded)}`;
    } catch {
      setError("تعذّر إنشاء رابط المشاركة. حاول مرة أخرى.");
      return "";
    }
  };

  const handleToggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    setCopied(false);
    setError("");
    setUrl(buildUrl());
    setOpen(true);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      fieldRef.current?.focus();
      fieldRef.current?.select();
    }
  };

  const shareNative = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: "قائمة قراءتي من مكتبة طيف",
        text: "اخترت هذه الكتب من مكتبة طيف — شارك قائمتك أو استوردها إلى مكتبتك.",
        url,
      });
    } catch {
      // إلغاء المستخدم للمشاركة ليس خطأ
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border-2 border-gold/50 bg-gold/10 px-5 py-2.5 text-xs font-extrabold text-gold-deep transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-primary"
      >
        <Share2 className="size-4" aria-hidden="true" />
        شارك قائمة قراءتك
      </button>

      {open ? (
        <div
          role="region"
          aria-label="رابط مشاركة قائمة القراءة"
          className="mt-3 w-full max-w-2xl rounded-2xl border border-gold/30 bg-gold/5 p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-heading">
              <Link2 className="size-3.5 text-gold-deep" aria-hidden="true" />
              رابط قائمة القراءة ({entries.length})
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid size-7 place-items-center rounded-full text-mist transition-colors hover:bg-sand hover:text-heading"
              aria-label="إغلاق رابط المشاركة"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>

          {error ? (
            <p role="alert" className="mt-3 text-xs font-bold text-rose-600">
              {error}
            </p>
          ) : (
            <>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-stretch">
                <textarea
                  id={fieldId}
                  ref={fieldRef}
                  readOnly
                  rows={2}
                  value={url}
                  dir="ltr"
                  onFocus={(event) => event.currentTarget.select()}
                  aria-label="رابط قائمة القراءة"
                  className="w-full flex-1 resize-none break-all rounded-xl border border-line-strong bg-surface px-3 py-2 font-mono text-[11px] leading-5 text-ink/80 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
                />
                <button
                  type="button"
                  onClick={() => void copyLink()}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-cream transition-colors hover:bg-secondary"
                >
                  {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                  {copied ? "تم النسخ" : "نسخ الرابط"}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`قائمة قراءتي من مكتبة طيف:\n${url}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#25d366]/50 px-3.5 py-2 text-[11px] font-extrabold text-[#128050] transition-colors hover:bg-[#25d366] hover:text-white"
                >
                  <MessageCircle className="size-3.5" aria-hidden="true" />
                  واتساب
                </a>
                {typeof navigator !== "undefined" && "share" in navigator ? (
                  <button
                    type="button"
                    onClick={() => void shareNative()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-3.5 py-2 text-[11px] font-extrabold text-ink/75 transition-colors hover:border-gold hover:text-heading"
                  >
                    <Share2 className="size-3.5" aria-hidden="true" />
                    مشاركة
                  </button>
                ) : null}
              </div>

              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-mist">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-gold-deep" aria-hidden="true" />
                يحتوي الرابط على عناوين الكتب وحالات القراءة فقط — بلا أسعار ولا أي بيانات شخصية.
              </p>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
