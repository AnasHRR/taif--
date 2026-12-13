/** هيكل تحميل مكتبة طيف — يمنع قفزة التصميم قبل قراءة LocalStorage */
export default function LibrarySkeleton() {
  return (
    <div aria-busy="true" aria-label="جارٍ تحميل مكتبتك" className="animate-pulse">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="h-24 rounded-2xl border border-line bg-surface shadow-card" />
        ))}
      </div>

      <div className="mt-8 h-14 rounded-full border border-line bg-surface shadow-card" />

      <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="flex gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
          >
            <div className="aspect-[3/4] w-20 shrink-0 rounded-lg bg-sand sm:w-24" />
            <div className="flex-1 space-y-3 py-1">
              <div className="h-3 w-20 rounded-full bg-sand" />
              <div className="h-4 w-full rounded-full bg-sand" />
              <div className="h-3 w-2/3 rounded-full bg-sand" />
              <div className="h-6 w-24 rounded-full bg-sand" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
