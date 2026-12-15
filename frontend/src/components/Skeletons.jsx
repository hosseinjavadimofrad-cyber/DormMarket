export function CampaignCardSkeleton() {
  return (
    <div className="h-full flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs animate-pulse">
      <div className="aspect-[16/10] w-full bg-slate-200/75 dark:bg-slate-800 relative">
        <div className="absolute top-3 right-3 h-6 w-24 rounded-full bg-white/70 dark:bg-slate-700" />
        <div className="absolute top-3 left-3 h-8 w-8 rounded-full bg-white/70 dark:bg-slate-700" />
      </div>
      <div className="p-5 flex-1 flex flex-col gap-3.5">
        <div className="space-y-2">
          <div className="h-4 w-3/4 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-1/2 rounded-md bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3.5 w-24 rounded bg-slate-200/70 dark:bg-slate-800" />
          <div className="h-3.5 w-16 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="mt-auto space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-end justify-between">
            <div className="space-y-1">
              <div className="h-3 w-16 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-5 w-28 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="h-4 w-16 rounded bg-slate-100 dark:bg-slate-800" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-3 w-8 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="flex gap-2 pt-1">
            <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-10 flex-1 rounded-xl bg-slate-200 dark:bg-slate-800" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="h-32 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80" />
      <div className="flex gap-2">
        <div className="h-10 w-40 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-40 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-10 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
            <div className="flex justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-5 w-48 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-3.5 w-72 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
              <div className="h-7 w-24 rounded-full bg-slate-200 dark:bg-slate-800" />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[1, 2, 3].map((j) => (
                <div key={j} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TransactionListSkeleton() {
  return (
    <div className="space-y-2.5 animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="h-5 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-28 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
              <div className="h-4 w-56 rounded bg-slate-100 dark:bg-slate-800" />
            </div>
          </div>
          <div className="space-y-1.5 sm:text-left">
            <div className="h-5 w-28 rounded bg-slate-200 dark:bg-slate-800 sm:mr-auto" />
            <div className="h-3.5 w-36 rounded bg-slate-100 dark:bg-slate-800/70 sm:mr-auto" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminStatsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-5 w-44 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-7 w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-1.5 grid grid-cols-2 md:grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((t) => (
          <div key={t} className="rounded-xl bg-slate-100 dark:bg-slate-800" />
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex items-start justify-between">
            <div className="space-y-2.5 flex-1">
              <div className="h-3.5 w-36 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="h-7 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-44 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 h-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6" />
        <div className="xl:col-span-5 h-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6" />
      </div>
    </div>
  );
}
