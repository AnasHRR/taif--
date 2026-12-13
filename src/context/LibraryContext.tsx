"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  LIBRARY_STORAGE_KEY,
  MAX_LIBRARY_ENTRIES,
  createLibraryEntry,
  parseStoredLibrary,
  type LibraryEntry,
  type ReadingStatus,
  type SharedLibraryEntry,
} from "@/lib/library";

interface LibraryContextValue {
  entries: LibraryEntry[];
  hydrated: boolean;
  count: number;
  favoritesCount: number;
  wantCount: number;
  readingCount: number;
  finishedCount: number;
  isFavorite: (bookId: string) => boolean;
  getEntry: (bookId: string) => LibraryEntry | undefined;
}

interface LibraryActions {
  toggleFavorite: (bookId: string) => void;
  setStatus: (bookId: string, status: ReadingStatus | null) => void;
  ensureInLibrary: (bookId: string, status?: ReadingStatus) => void;
  removeFromLibrary: (bookId: string) => void;
  importEntries: (entries: SharedLibraryEntry[]) => void;
  clearLibrary: () => void;
  dismissNotice: () => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

/**
 * الإجراءات في سياق مستقل الهوية — مثل سياق السلة — كي لا يُعاد رسم كل
 * زر حفظ في الصفحة عند تغيّر أي كتاب آخر في المكتبة.
 */
const LibraryActionsContext = createContext<LibraryActions | null>(null);

function sortEntries(entries: LibraryEntry[]): LibraryEntry[] {
  return [...entries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [entriesById, setEntriesById] = useState<Record<string, LibraryEntry>>({});
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // تحميل من LocalStorage بعد الترطيب فقط — يضمن تطابق خادم/عميل
  useEffect(() => {
    const stored = parseStoredLibrary(window.localStorage.getItem(LIBRARY_STORAGE_KEY));
    if (stored.length > 0) {
      setEntriesById(Object.fromEntries(stored.map((entry) => [entry.bookId, entry])));
    }
    setHydrated(true);
  }, []);

  // حفظ تلقائي بعد كل تغيير
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(Object.values(entriesById)));
    } catch {
      // التخزين قد يكون ممتلئاً أو معطّلاً — لا نعطّل الواجهة بسببه
    }
  }, [entriesById, hydrated]);

  // مزامنة بين التبويبات المفتوحة
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== LIBRARY_STORAGE_KEY) return;
      const next = parseStoredLibrary(event.newValue);
      setEntriesById(Object.fromEntries(next.map((entry) => [entry.bookId, entry])));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // إخفاء رسالة الإجراء
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const toggleFavorite = useCallback((bookId: string) => {
    setEntriesById((previous) => {
      const existing = previous[bookId];
      if (!existing) {
        return { ...previous, [bookId]: createLibraryEntry(bookId, { favorite: true }) };
      }
      return {
        ...previous,
        [bookId]: {
          ...existing,
          favorite: !existing.favorite,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  }, []);

  const setStatus = useCallback((bookId: string, status: ReadingStatus | null) => {
    setEntriesById((previous) => {
      const existing = previous[bookId];
      if (!existing) {
        if (status === null) return previous;
        return { ...previous, [bookId]: createLibraryEntry(bookId, { status }) };
      }
      return {
        ...previous,
        [bookId]: { ...existing, status, updatedAt: new Date().toISOString() },
      };
    });
  }, []);

  const ensureInLibrary = useCallback((bookId: string, status: ReadingStatus = "want") => {
    setEntriesById((previous) => {
      if (previous[bookId]) return previous;
      return { ...previous, [bookId]: createLibraryEntry(bookId, { status }) };
    });
  }, []);

  const removeFromLibrary = useCallback((bookId: string) => {
    setEntriesById((previous) => {
      if (!previous[bookId]) return previous;
      const next = { ...previous };
      delete next[bookId];
      return next;
    });
  }, []);

  const importEntries = useCallback((incoming: SharedLibraryEntry[]) => {
    setEntriesById((previous) => {
      const next = { ...previous };
      for (const item of incoming) {
        if (!next[item.bookId]) {
          if (Object.keys(next).length >= MAX_LIBRARY_ENTRIES) break;
          next[item.bookId] = createLibraryEntry(item.bookId, {
            favorite: item.favorite,
            status: item.status,
          });
          continue;
        }
        // لا نطمس اختيارات الزائر الحالية؛ نضيف فقط ما كان ناقصاً
        const existing = next[item.bookId];
        const favorite = existing.favorite || item.favorite;
        const status = existing.status ?? item.status;
        if (favorite !== existing.favorite || status !== existing.status) {
          next[item.bookId] = {
            ...existing,
            favorite,
            status,
            updatedAt: new Date().toISOString(),
          };
        }
      }
      return next;
    });
    setNotice("تمت مزامنة قائمة القراءة مع مكتبتك");
  }, []);

  const clearLibrary = useCallback(() => {
    setEntriesById({});
    setNotice("أُفرغت مكتبتك");
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  const entries = useMemo(() => sortEntries(Object.values(entriesById)), [entriesById]);

  const value = useMemo<LibraryContextValue>(() => {
    let favoritesCount = 0;
    let wantCount = 0;
    let readingCount = 0;
    let finishedCount = 0;

    for (const entry of entries) {
      if (entry.favorite) favoritesCount += 1;
      if (entry.status === "want") wantCount += 1;
      else if (entry.status === "reading") readingCount += 1;
      else if (entry.status === "finished") finishedCount += 1;
    }

    return {
      entries,
      hydrated,
      count: entries.length,
      favoritesCount,
      wantCount,
      readingCount,
      finishedCount,
      isFavorite: (bookId: string) => entriesById[bookId]?.favorite ?? false,
      getEntry: (bookId: string) => entriesById[bookId],
    };
  }, [entries, entriesById, hydrated]);

  const actions = useMemo<LibraryActions>(
    () => ({
      toggleFavorite,
      setStatus,
      ensureInLibrary,
      removeFromLibrary,
      importEntries,
      clearLibrary,
      dismissNotice,
    }),
    [
      toggleFavorite,
      setStatus,
      ensureInLibrary,
      removeFromLibrary,
      importEntries,
      clearLibrary,
      dismissNotice,
    ],
  );

  return (
    <LibraryActionsContext.Provider value={actions}>
      <LibraryContext.Provider value={value}>
        {children}
        {notice ? (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 rounded-full border border-gold/40 bg-primary px-5 py-2.5 text-xs font-bold text-cream shadow-luxe"
          >
            {notice}
          </div>
        ) : null}
      </LibraryContext.Provider>
    </LibraryActionsContext.Provider>
  );
}

export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error("useLibrary must be used within 'LibraryProvider'");
  }
  return context;
}

export function useLibraryActions(): LibraryActions {
  const context = useContext(LibraryActionsContext);
  if (!context) {
    throw new Error("useLibraryActions must be used within <LibraryProvider>");
  }
  return context;
}
