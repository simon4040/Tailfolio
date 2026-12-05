export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-4" aria-busy aria-label="Loading asset">
      <div className="h-11 w-24 animate-pulse rounded-xl bg-border/70" />
      <div className="animate-pulse rounded-3xl border border-border bg-surface/80 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="size-14 rounded-full bg-border" />
          <div className="space-y-2">
            <div className="h-5 w-40 rounded bg-border" />
            <div className="h-3.5 w-24 rounded bg-border" />
          </div>
        </div>
        <div className="mt-5 h-11 w-48 rounded-lg bg-border" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-14 rounded-2xl bg-border/60" />
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-56 animate-pulse rounded-3xl border border-border bg-surface/80" />
        ))}
      </div>
    </div>
  );
}
