export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" aria-busy aria-label="Loading token">
      <div className="h-9 w-44 animate-pulse rounded-lg bg-border/70" />

      <div className="animate-pulse rounded-3xl border border-border bg-surface/80 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="size-14 rounded-full bg-border" />
          <div className="space-y-2">
            <div className="h-5 w-36 rounded bg-border" />
            <div className="h-3.5 w-16 rounded bg-border" />
          </div>
        </div>
        <div className="mt-5 h-11 w-52 rounded-lg bg-border" />
        <div className="mt-3 flex gap-4">
          <div className="h-6 w-24 rounded-full bg-border" />
          <div className="h-6 w-24 rounded-full bg-border" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <div className="h-11 w-full rounded-xl bg-border sm:w-48" />
          <div className="h-11 flex-1 rounded-xl bg-border/70 sm:w-52 sm:flex-none" />
          <div className="h-11 flex-1 rounded-xl bg-border/70 sm:w-28 sm:flex-none" />
        </div>
      </div>

      <div className="animate-pulse rounded-3xl border border-border bg-surface/80 p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-3 w-28 rounded bg-border" />
            <div className="h-5 w-16 rounded bg-border" />
          </div>
          <div className="h-11 w-32 rounded-xl bg-border" />
        </div>
        <div className="mt-4 h-52 rounded-2xl bg-border/50 sm:h-72" />
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[74px] animate-pulse rounded-2xl border border-border bg-surface/70" style={{ animationDelay: `${i * 50}ms` }} />
        ))}
      </div>
    </div>
  );
}
