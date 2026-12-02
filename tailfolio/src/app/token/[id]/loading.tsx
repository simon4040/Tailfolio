export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" aria-busy>
      <div className="h-5 w-40 animate-pulse rounded bg-border" />
      <div className="animate-pulse rounded-3xl border border-border bg-surface/80 p-5">
        <div className="flex items-center gap-4">
          <div className="size-14 rounded-full bg-border" />
          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-border" />
            <div className="h-3 w-20 rounded bg-border" />
          </div>
        </div>
        <div className="mt-6 h-10 w-48 rounded bg-border" />
        <div className="mt-5 h-52 rounded-2xl bg-border/60" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-[72px] animate-pulse rounded-2xl border border-border bg-surface/70" style={{ animationDelay: `${i * 50}ms` }} />
        ))}
      </div>
    </div>
  );
}
