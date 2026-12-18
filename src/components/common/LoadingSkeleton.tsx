export function OverviewLoadingSkeleton() {
  return (
    <div
      className="space-y-6 animate-pulse"
      role="status"
      aria-label="Loading dashboard data"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-28 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-lg bg-slate-100" />
            </div>
            <div className="mt-4 h-8 w-32 rounded bg-slate-200" />
            <div className="mt-3 h-3.5 w-40 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-11 w-full rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="h-5 w-44 rounded bg-slate-200" />
          <div className="mt-5 h-3.5 w-full rounded-full bg-slate-100" />
          <div className="mt-6 space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-16 w-full rounded-lg bg-slate-100" />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Loading FinGuard AI dashboard metrics...</span>
    </div>
  );
}

export function TableLoadingSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div
      className="space-y-3 p-6 animate-pulse"
      role="status"
      aria-label="Loading invoice register"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-12 w-full rounded-lg bg-slate-100" />
      ))}
      <span className="sr-only">Loading invoices...</span>
    </div>
  );
}
