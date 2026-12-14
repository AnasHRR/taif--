"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Bot,
  Heart,
  LibraryBig,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";
import type { CatalogBook } from "@/lib/catalog";
import {
  READING_STATUSES,
  READING_STATUS_LABELS,
  decodeReadingList,
  type ReadingStatus,
  type SharedLibraryEntry,
} from "@/lib/library";
import { booksCountLabel, cx, formatPrice } from "@/lib/utils";
import { useLibrary, useLibraryActions } from "@/context/LibraryContext";
import SearchBar from "@/components/SearchBar";
import BookCover from "@/components/BookCover";
import LibraryBookCard from "@/components/library/LibraryBookCard";
import LibrarySkeleton from "@/components/library/LibrarySkeleton";
import ReadingListShare from "@/components/library/ReadingListShare";

type TabKey = "all" | "favorites" | ReadingStatus;

interface MyLibraryViewProps {
  catalog: CatalogBook[];
}

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "all", label: "كل المكتبة" },
  { key: "favorites", label: "المفضلة" },
  ...READING_STATUSES.map((status) => ({
    key: status,
    label: READING_STATUS_LABELS[status],
  })),
];

const PICKER_PAGE_SIZE = 12;

function matchesBook(book: CatalogBook, query: string): boolean {
  return (
    book.title.includes(query) ||
    book.author.includes(query) ||
    book.categoryName.includes(query)
  );
}

function openAssistant() {
  window.dispatchEvent(new Event("taif:open-assistant"));
}

/** صفحة مكتبتي: تصفية، بحث، إضافة كتب، ومشاركة القائمة */
export default function MyLibraryView({ catalog }: MyLibraryViewProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { entries, hydrated } = useLibrary();
  const { importEntries } = useLibraryActions();

  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());

  const [pickerOpen, setPickerOpen] = useState(false);

  const [sharedEntries, setSharedEntries] = useState<SharedLibraryEntry[] | null>(null);
  const [sharedInvalid, setSharedInvalid] = useState(false);

  const listParam = searchParams.get("list");

  const catalogById = useMemo(
    () => new Map(catalog.map((book) => [book.id, book])),
    [catalog],
  );

  // نقرأ الرابط بعد الترطيب فقط، كي يبقى الخادم والعميل متطابقين
  useEffect(() => {
    if (!hydrated) return;
    if (!listParam) {
      setSharedEntries(null);
      setSharedInvalid(false);
      return;
    }
    const decoded = decodeReadingList(listParam);
    if (decoded) {
      setSharedEntries(decoded);
      setSharedInvalid(false);
    } else {
      setSharedEntries(null);
      setSharedInvalid(true);
    }
  }, [hydrated, listParam]);

  const saved = useMemo(
    () =>
      entries.flatMap((entry) => {
        const book = catalogById.get(entry.bookId);
        return book ? [{ book, entry }] : [];
      }),
    [entries, catalogById],
  );

  const tabCounts = useMemo(() => {
    const counts: Record<TabKey, number> = {
      all: saved.length,
      favorites: 0,
      want: 0,
      reading: 0,
      finished: 0,
    };
    for (const { entry } of saved) {
      if (entry.favorite) counts.favorites += 1;
      if (entry.status) counts[entry.status] += 1;
    }
    return counts;
  }, [saved]);

  const filtered = useMemo(() => {
    return saved.filter(({ book, entry }) => {
      if (tab === "favorites" && !entry.favorite) return false;
      if (tab !== "all" && tab !== "favorites" && entry.status !== tab) return false;
      if (deferredQuery && !matchesBook(book, deferredQuery)) return false;
      return true;
    });
  }, [saved, tab, deferredQuery]);

  const sharedBooks = useMemo(() => {
    if (!sharedEntries) return [];
    return sharedEntries.flatMap((item) => {
      const book = catalogById.get(item.bookId);
      return book ? [{ book, item }] : [];
    });
  }, [sharedEntries, catalogById]);

  const clearSharedParam = () => {
    setSharedEntries(null);
    setSharedInvalid(false);
    router.replace("/my-library", { scroll: false });
  };

  const importShared = () => {
    if (!sharedEntries) return;
    const known = sharedEntries.filter((item) => catalogById.has(item.bookId));
    importEntries(known);
    clearSharedParam();
  };

  if (!hydrated) {
    return <LibrarySkeleton />;
  }

  const hasLibrary = saved.length > 0;

  return (
    <div>
      {/* قائمة قراءة مشتركة */}
      {sharedInvalid ? (
        <div
          role="alert"
          className="mb-7 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
          <p className="flex-1 font-bold">رابط قائمة القراءة غير صالح أو تالف — قد يكون نُسخ ناقصاً.</p>
          <button
            type="button"
            onClick={clearSharedParam}
            className="grid size-8 place-items-center rounded-full text-amber-900/70 transition-colors hover:bg-amber-100"
            aria-label="إغلاق التنبيه"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {sharedBooks.length > 0 ? (
        <section
          aria-label="قائمة قراءة مشتركة"
          className="relative mb-8 overflow-hidden rounded-3xl border border-gold/35 bg-gold/[0.07] p-5 shadow-card sm:p-6"
        >
          <div aria-hidden="true" className="absolute -left-16 -top-16 size-48 rounded-full bg-gold/15 blur-3xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-gold px-3.5 py-1 text-[11px] font-black text-primary shadow-gold">
                <Sparkles className="size-3.5" aria-hidden="true" />
                قائمة قراءة مشتركة
              </span>
              <h2 className="mt-3 font-display text-xl font-black text-heading sm:text-2xl">
                وصلتك {booksCountLabel(sharedBooks.length)}
              </h2>
              <p className="mt-1 text-xs leading-6 text-mist sm:text-sm">
                استورد القائمة إلى مكتبتك، أو تصفّح كل كتاب على حدة.
              </p>
            </div>
            <button
              type="button"
              onClick={clearSharedParam}
              className="grid size-9 place-items-center rounded-full text-mist transition-colors hover:bg-sand hover:text-heading"
              aria-label="إغلاق القائمة المشتركة"
            >
              <X className="size-4.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative mt-5 flex flex-wrap items-end gap-3">
            <div className="flex -space-x-3 rtl:space-x-reverse">
              {sharedBooks.slice(0, 5).map(({ book }) => (
                <Link
                  key={book.id}
                  href={book.path}
                  className="block w-12 shrink-0 transition-transform duration-300 hover:-translate-y-1"
                  aria-label={book.title}
                >
                  <BookCover book={book} size="xs" className="shadow-card ring-2 ring-page" />
                </Link>
              ))}
            </div>
            {sharedBooks.length > 5 ? (
              <span className="text-xs font-bold text-mist">+{sharedBooks.length - 5}</span>
            ) : null}
          </div>

          <div className="relative mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={importShared}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-extrabold text-cream shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:bg-secondary"
            >
              <Plus className="size-4" aria-hidden="true" />
              أضف القائمة إلى مكتبتي
            </button>
            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-accent transition-colors hover:text-gold-deep"
            >
              تصفّح الكتب
              <ArrowLeft className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : null}

      {hasLibrary ? (
        <>
          {/* إحصاءات سريعة */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <StatCard
              icon={BookMarked}
              label="في مكتبتي"
              value={saved.length}
              tone="primary"
              onClick={() => setTab("all")}
            />
            <StatCard
              icon={BookmarkPlus}
              label={READING_STATUS_LABELS.want}
              value={tabCounts.want}
              onClick={() => setTab("want")}
            />
            <StatCard
              icon={BookOpenCheck}
              label={READING_STATUS_LABELS.reading}
              value={tabCounts.reading}
              onClick={() => setTab("reading")}
            />
            <StatCard
              icon={CheckCircle2}
              label={READING_STATUS_LABELS.finished}
              value={tabCounts.finished}
              onClick={() => setTab("finished")}
            />
          </div>

          {/* التبويبات وأدوات الإدارة */}
          <div className="mt-8 flex flex-col gap-4">
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {TABS.map((item) => {
                const active = tab === item.key;
                const count = tabCounts[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    aria-pressed={active}
                    className={cx(
                      "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-extrabold transition-all duration-300",
                      active
                        ? "border-primary bg-primary text-cream shadow-card"
                        : "border-line-strong bg-surface text-ink/70 hover:border-gold hover:text-heading",
                    )}
                  >
                    {item.label}
                    <span
                      className={cx(
                        "grid min-w-5 place-items-center rounded-full px-1.5 py-0.5 text-[10px] font-black",
                        active ? "bg-gold text-primary" : "bg-sand text-mist",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center">
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="ابحث في مكتبتك عن كتاب أو مؤلف…"
                className="flex-1"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickerOpen((value) => !value)}
                  aria-expanded={pickerOpen}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-xs font-extrabold text-cream transition-colors hover:bg-secondary"
                >
                  {pickerOpen ? <X className="size-3.5" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
                  {pickerOpen ? "إغلاق الإضافة" : "أضف كتباً"}
                </button>
                <ReadingListShare entries={saved.map(({ entry }) => entry)} />
              </div>
            </div>
          </div>

          {/* لوحة إضافة كتب من الكتالوج */}
          {pickerOpen ? (
            <CatalogPicker
              catalog={catalog}
              onClose={() => setPickerOpen(false)}
              description="يُضاف الكتاب إلى «أريد أن أقرأ»، ثم غيّر حالته متى شئت."
            />
          ) : null}

          {/* الكتب */}
          <div className="mt-7">
            {filtered.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map(({ book, entry }) => (
                  <LibraryBookCard key={book.id} book={book} entry={entry} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-line-strong bg-surface/60 px-6 py-16 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-sand text-mist">
                  <BookOpen className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-lg font-bold text-heading">
                  {deferredQuery ? "لا نتائج داخل مكتبتك" : "هذا الرف فارغ"}
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm leading-7 text-mist">
                  {deferredQuery
                    ? "جرّب كلمة أخرى أو امسح البحث لعرض كل كتبك."
                    : "أضف كتباً إلى هذا التصنيف من كتالوج طيف أو من صفحة أي كتاب."}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {deferredQuery ? (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      className="rounded-full bg-primary px-5 py-2.5 text-xs font-extrabold text-cream transition-colors hover:bg-secondary"
                    >
                      مسح البحث
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-extrabold text-cream transition-colors hover:bg-secondary"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      أضف كتباً من الكتالوج
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab("all")}
                    className="rounded-full border border-line-strong px-5 py-2.5 text-xs font-bold text-ink/75 transition-colors hover:border-gold hover:text-heading"
                  >
                    عرض كل المكتبة
                  </button>
                </div>
              </div>
            )}
          </div>

          <p className="mt-10 flex items-start justify-center gap-2 text-center text-[11px] leading-6 text-mist">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-deep" aria-hidden="true" />
            مكتبتك محفوظة في متصفحك فقط (LocalStorage) — بلا حساب، وبلا إرسال أي بيانات شخصية.
          </p>
        </>
      ) : (
        <>
          {/* حالة فارغة */}
          <section className="relative isolate overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-16 text-center shadow-card sm:py-20">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
              <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgb(201_164_92/0.16),transparent_70%)]" />
              <div className="absolute -bottom-20 left-1/4 size-56 rounded-full bg-secondary/10 blur-3xl" />
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-gold/50 to-transparent" />
            </div>

            <span className="mx-auto grid size-20 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold-deep shadow-gold">
              <LibraryBig className="size-9" aria-hidden="true" />
            </span>
            <h2 className="mt-6 font-display text-2xl font-black text-heading sm:text-3xl">
              مكتبتك تنتظر أول كتاب
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-8 text-mist">
              احفظ ما تحب في المفضلة، رتّب قراءاتك القادمة، وتابع ما تقرأه الآن —
              كل ذلك في مكان واحد، دون تسجيل.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/library"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-extrabold text-cream shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:bg-secondary"
              >
                <BookOpen className="size-4.5" aria-hidden="true" />
                تصفّح الكتب
              </Link>
              <button
                type="button"
                onClick={() => {
                  setPickerOpen(true);
                  setTab("all");
                }}
                className="inline-flex items-center gap-2 rounded-full border-2 border-gold/50 bg-gold/10 px-6 py-3 text-sm font-extrabold text-gold-deep transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-primary"
              >
                <Plus className="size-4" aria-hidden="true" />
                أضف من الكتالوج
              </button>
              <button
                type="button"
                onClick={openAssistant}
                className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-6 py-3 text-sm font-extrabold text-ink/75 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:text-heading"
              >
                <Bot className="size-4 text-gold-deep" aria-hidden="true" />
                اسأل مساعد طيف
              </button>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-3 border-t border-dashed border-line pt-7 text-center">
              <div>
                <Heart className="mx-auto size-5 text-gold-deep" aria-hidden="true" />
                <p className="mt-1.5 text-[11px] font-bold text-mist">مفضلة</p>
              </div>
              <div>
                <BookOpenCheck className="mx-auto size-5 text-gold-deep" aria-hidden="true" />
                <p className="mt-1.5 text-[11px] font-bold text-mist">أقرأ الآن</p>
              </div>
              <div>
                <CheckCircle2 className="mx-auto size-5 text-gold-deep" aria-hidden="true" />
                <p className="mt-1.5 text-[11px] font-bold text-mist">أنهيت</p>
              </div>
            </div>
          </section>

          {pickerOpen ? (
            <CatalogPicker
              catalog={catalog}
              onClose={() => setPickerOpen(false)}
              description="اختر كتاباً ليُضاف إلى «أريد أن أقرأ» — وستجد كل مكتبتك هنا بعد أول كتاب."
            />
          ) : null}
        </>
      )}
    </div>
  );
}

interface CatalogPickerProps {
  catalog: CatalogBook[];
  onClose: () => void;
  description: string;
}

/** لوحة إضافة كتب من الكتالوج — بحث مستقل وترقيم بسيط لتقليل عناصر DOM */
function CatalogPicker({ catalog, onClose, description }: CatalogPickerProps) {
  const { getEntry } = useLibrary();
  const { ensureInLibrary } = useLibraryActions();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim());
  const [limit, setLimit] = useState(PICKER_PAGE_SIZE);

  const matches = useMemo(
    () =>
      deferredQuery
        ? catalog.filter((book) => matchesBook(book, deferredQuery))
        : catalog,
    [catalog, deferredQuery],
  );
  const results = matches.slice(0, limit);

  return (
    <section
      aria-label="إضافة كتب من الكتالوج"
      className="mt-6 rounded-3xl border border-gold/30 bg-gold/[0.04] p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-extrabold text-heading">أضف من كتالوج طيف</h2>
          <p className="mt-1 text-xs leading-6 text-mist">{description}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-surface px-3 py-1.5 text-[11px] font-bold text-mist shadow-card">
            {booksCountLabel(matches.length)}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-full text-mist transition-colors hover:bg-sand hover:text-heading"
            aria-label="إغلاق لوحة الإضافة"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4">
        <SearchBar
          value={query}
          onChange={(value) => {
            setQuery(value);
            setLimit(PICKER_PAGE_SIZE);
          }}
          placeholder="ابحث في كل كتب المكتبة…"
        />
      </div>

      {results.length > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {results.map((book) => {
            const inLibrary = Boolean(getEntry(book.id));
            return (
              <article
                key={book.id}
                className="flex gap-3 rounded-2xl border border-line bg-surface p-2.5 shadow-card"
              >
                <Link href={book.path} className="block w-14 shrink-0" aria-label={book.title}>
                  <BookCover book={book} size="xs" className="rounded-md" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={book.path}
                    className="line-clamp-2 font-display text-[12px] font-extrabold leading-5 text-heading transition-colors hover:text-accent"
                  >
                    {book.title}
                  </Link>
                  <p className="truncate text-[10px] text-mist">{book.author}</p>
                  <p className="mt-auto pt-1 text-[10.5px] font-black text-heading">
                    {formatPrice(book.price)}
                  </p>
                  <button
                    type="button"
                    disabled={inLibrary}
                    onClick={() => ensureInLibrary(book.id, "want")}
                    className={cx(
                      "mt-1.5 inline-flex items-center justify-center gap-1 rounded-full px-2 py-1 text-[10px] font-extrabold transition-colors",
                      inLibrary
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gold/15 text-gold-deep hover:bg-gold hover:text-primary",
                    )}
                  >
                    {inLibrary ? (
                      <>
                        <Check className="size-3" aria-hidden="true" />
                        في مكتبتك
                      </>
                    ) : (
                      <>
                        <Plus className="size-3" aria-hidden="true" />
                        أضف
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface/70 px-5 py-8 text-center text-sm text-mist">
          لا توجد كتب مطابقة لبحثك.
        </p>
      )}

      {limit < matches.length ? (
        <div className="mt-5 text-center">
          <button
            type="button"
            onClick={() => setLimit((value) => value + PICKER_PAGE_SIZE)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-5 py-2.5 text-xs font-bold text-ink/75 transition-colors hover:border-gold hover:text-heading"
          >
            عرض المزيد
            <ArrowLeft className="size-3.5 -rotate-90" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </section>
  );
}

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: "primary";
  onClick: () => void;
}

function StatCard({ icon: Icon, label, value, tone, onClick }: StatCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "group flex items-center gap-3 rounded-2xl border p-4 text-start shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-luxe",
        tone === "primary"
          ? "border-primary bg-primary text-cream"
          : "border-line bg-surface text-ink hover:border-gold/45",
      )}
    >
      <span
        className={cx(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          tone === "primary" ? "bg-gold text-primary" : "bg-gold/10 text-gold-deep",
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-xl font-black leading-none">{value}</span>
        <span
          className={cx(
            "mt-1 block truncate text-[11px] font-bold",
            tone === "primary" ? "text-cream/70" : "text-mist",
          )}
        >
          {label}
        </span>
      </span>
    </button>
  );
}
