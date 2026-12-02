"use client";

import { useRouter } from "next/navigation";
import { RefreshCw, WifiOff } from "lucide-react";
import { TOKEN_GRID, TokenCardSkeleton } from "@/components/tokens/token-card";

export function RadarSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-[74px] animate-pulse rounded-2xl border border-border bg-surface/70" style={{ animationDelay: `${i * 60}ms` }} />
        ))}
      </div>
      <div className="h-[150px] animate-pulse rounded-3xl border border-border bg-surface/70" />
      <div className={TOKEN_GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <TokenCardSkeleton key={i} delay={i * 70} />
        ))}
      </div>
    </div>
  );
}

export function RadarError({ message }: { message: string }) {
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface/80 py-14 text-center backdrop-blur">
      <WifiOff className="mx-auto size-8 text-muted" />
      <p className="mt-4 font-medium">Radar lost signal</p>
      <p className="mt-2 px-6 text-sm text-muted">{message}</p>
      <button onClick={() => router.refresh()} className="mx-auto mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-medium text-bg">
        <RefreshCw className="size-4" /> Try again
      </button>
    </div>
  );
}
