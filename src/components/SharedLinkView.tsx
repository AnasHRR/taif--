"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  MessageCircle,
  ShieldCheck,
  ShoppingBasket,
} from "lucide-react";
import { useCart } from "@/hooks/useCart";
import {
  decryptShare,
  parseShareLink,
  type SharedPayload,
} from "@/lib/secure-share";
import { buildBookInquiryMessage, getWhatsAppUrl } from "@/lib/whatsapp";
import { booksCountLabel, formatPrice } from "@/lib/utils";
import { getBookPath } from "@/lib/book-tokens";
import BookCover from "@/components/BookCover";

type ViewState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; payload: SharedPayload };

/**
 * يعرض محتوى رابط مشفّر تم فك تشفيره محلياً:
 * كتاب مفرد، أو سلة كتب مشتركة قابلة للإضافة إلى سلة الزائر.
 */
export default function SharedLinkView() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get("d");
  const { addItem } = useCart();
  const [state, setState] = useState<ViewState>({ status: "loading" });
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    setAdded(false);

    const { key } = parseShareLink(window.location.href);
    if (!tokenParam || !key) {
      setState({
        status: "error",
        message:
          "الرابط غير مكتمل: يجب نسخه كاملاً، بما في ذلك الجزء الأخير الذي يبدأ بالعلامة # (مفتاح فك التشفير).",
      });
      return () => {
        active = false;
      };
    }

    setState({ status: "loading" });
    decryptShare(tokenParam, key)
      .then((payload) => {
        if (active) setState({ status: "ready", payload });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setState({
          status: "error",
          message: cause instanceof Error ? cause.message : "تعذّر فك تشفير الرابط.",
        });
      });

    return () => {
      active = false;
    };
  }, [tokenParam]);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-2xl" aria-busy="true" aria-label="جارٍ فك تشفير الرابط">
        <div className="h-14 animate-pulse rounded-full bg-white shadow-card" />
        <div className="mt-5 h-64 animate-pulse rounded-3xl bg-white shadow-card" />
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center gap-5 rounded-3xl border border-dashed border-rose-200 bg-white/80 px-8 py-12 text-center shadow-card">
        <span className="grid size-16 place-items-center rounded-full bg-rose-50 text-rose-600">
          <AlertTriangle className="size-8" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-xl font-extrabold text-ink">تعذّر فتح الرابط المشفّر</h2>
          <p className="mt-2 text-sm leading-7 text-mist">{state.message}</p>
        </div>
        <ul className="w-full space-y-2 rounded-2xl bg-sand/70 p-4 text-start text-xs leading-6 text-ink/75">
          <li>• انسخ الرابط كاملاً من زر «مشاركة برابط مشفّر»، ولا تحذف ما بعد العلامة #.</li>
          <li>• بعض تطبيقات الدردشة قد تقصّ الرابط الطويل — افتحه مباشرة في المتصفح.</li>
          <li>• الرابط المشفّر لا يعمل إذا عُدّل أي حرف فيه.</li>
        </ul>
        <Link
          href="/library"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-extrabold text-cream shadow-card transition-colors hover:bg-secondary"
        >
          تصفح جميع الكتب
        </Link>
      </div>
    );
  }

  const { payload } = state;
  const count = payload.items.reduce((sum, item) => sum + item.quantity, 0);
  const total = payload.items.reduce((sum, item) => sum + item.book.price * item.quantity, 0);
  const isBook = payload.kind === "book";
  const first = payload.items[0];

  const addEverything = () => {
    payload.items.forEach(({ book, quantity }) => addItem(book, quantity));
    setAdded(true);
  };

  const whatsappUrl = isBook
    ? getWhatsAppUrl(
        buildBookInquiryMessage(
          first.book.title,
          first.book.author,
          first.book.price,
          first.quantity,
        ),
      )
    : getWhatsAppUrl(
        [
          "مرحباً مكتبة طيف،",
          "",
          "وصلتني قائمة كتب عبر رابط مشفّر وأرغب في طلبها:",
          "",
          ...payload.items.map(
            ({ book, quantity }) =>
              `${book.title} × ${quantity} = ${formatPrice(book.price * quantity)}`,
          ),
          "",
          `المجموع الإجمالي: ${formatPrice(total)}`,
          "",
          "شكراً لكم.",
        ].join("\n"),
      );

  return (
    <div className="mx-auto max-w-2xl">
      {/* شريط الحالة */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700">
          <Lock className="size-3.5" aria-hidden="true" />
          تم فك التشفير في متصفحك
        </span>
        <span className="text-xs font-bold text-mist">
          {isBook ? "كتاب مشترك" : "سلة كتب مشتركة"} · {booksCountLabel(count)}
        </span>
      </div>

      <div className="mt-5 overflow-hidden rounded-3xl border border-primary/8 bg-white shadow-card">
        {isBook ? (
          <div className="grid gap-5 p-5 sm:grid-cols-[9rem_1fr] sm:gap-7 sm:p-7">
            <Link href={getBookPath(first.book)} className="mx-auto block w-32 sm:mx-0 sm:w-full">
              <BookCover book={first.book} size="sm" className="shadow-card" />
            </Link>
            <div className="min-w-0 text-center sm:text-start">
              <Link
                href={getBookPath(first.book)}
                className="font-display text-xl font-black leading-snug text-primary transition-colors hover:text-secondary sm:text-2xl"
              >
                {first.book.title}
              </Link>
              <p className="mt-1.5 text-sm text-mist">
                بقلم <span className="font-bold text-ink">{first.book.author}</span>
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                <span className="font-display text-2xl font-black text-gradient-gold">
                  {formatPrice(first.book.price)}
                </span>
                <span className="rounded-full bg-secondary/8 px-3 py-1 text-xs font-bold text-secondary">
                  الكمية المطلوبة: {first.quantity}
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-primary">
                الإجمالي: {formatPrice(first.book.price * first.quantity)}
              </p>
            </div>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-primary/8">
              {payload.items.map(({ book, quantity }) => (
                <li key={book.id} className="flex gap-3.5 p-4 sm:gap-5 sm:p-5">
                  <Link href={getBookPath(book)} className="block w-16 shrink-0">
                    <BookCover book={book} size="xs" className="rounded-md shadow-card" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <Link
                      href={getBookPath(book)}
                      className="line-clamp-1 font-display text-sm font-extrabold text-ink transition-colors hover:text-secondary sm:text-base"
                    >
                      {book.title}
                    </Link>
                    <p className="line-clamp-1 text-xs text-mist">{book.author}</p>
                    <p className="mt-1 text-xs text-mist">
                      {formatPrice(book.price)} × {quantity}
                    </p>
                  </div>
                  <p className="self-center font-display text-sm font-black text-primary sm:text-base">
                    {formatPrice(book.price * quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-dashed border-primary/15 bg-cream/60 px-5 py-4">
              <span className="text-sm font-bold text-ink">المجموع الإجمالي</span>
              <span className="font-display text-xl font-black text-gradient-gold">
                {formatPrice(total)}
              </span>
            </div>
          </>
        )}

        <div className="grid gap-3 border-t border-primary/8 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={addEverything}
              disabled={added}
              className="inline-flex items-center gap-2.5 rounded-full bg-primary px-7 py-3.5 text-sm font-extrabold text-cream shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:bg-secondary disabled:translate-y-0 disabled:bg-emerald-600"
            >
              {added ? (
                <CheckCircle2 className="size-4.5" aria-hidden="true" />
              ) : (
                <ShoppingBasket className="size-4.5" aria-hidden="true" />
              )}
              {added
                ? "أُضيف إلى سلتك"
                : isBook
                  ? "أضف هذا الكتاب إلى سلتي"
                  : "أضف كل الكتب إلى سلتي"}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-full border-2 border-[#25d366]/50 px-6 py-3 text-sm font-extrabold text-[#128050] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#25d366] hover:bg-[#25d366] hover:text-white"
            >
              <MessageCircle className="size-4.5" aria-hidden="true" />
              اطلب عبر واتساب
            </a>
          </div>

          {added ? (
            <p
              role="status"
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold leading-5 text-emerald-700"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              أُضيفت الكتب إلى سلتك.
              <Link href="/cart" className="inline-flex items-center gap-1 underline underline-offset-4">
                أكمل طلبك
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </Link>
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-gold/30 bg-gold/10 p-4">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-gold-deep" aria-hidden="true" />
        <p className="text-xs leading-6 text-ink/75">
          فُكّ التشفير داخل متصفحك فقط — المفتاح الموجود بعد{" "}
          <span dir="ltr" className="font-mono">
            #
          </span>{" "}
          لم يُرسل إلى أي خادم. الأسعار معروضة كما وردت في الرابط المشترك، ويُعتمد السعر
          النهائي عند تأكيد الطلب مع المكتبة.
        </p>
      </div>
    </div>
  );
}
