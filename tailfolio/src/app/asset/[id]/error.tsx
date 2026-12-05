"use client";

import Link from "next/link";
import { RefreshCw, TriangleAlert } from "lucide-react";

export default function AssetError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface/80 px-6 py-12 text-center backdrop-blur">
      <span className="mx-auto grid size-14 place-items-center rounded-full border border-amber-300/30 bg-amber-300/10">
        <TriangleAlert className="size-6 text-amber-300" />
      </span>
      <h1 className="mt-5 text-lg font-semibold tracking-tight">Couldn’t load this asset</h1>
      <p className="mt-2 text-pretty text-sm text-muted">CoinGecko may be busy or the RWA data isn’t available on your API plan. Try again in a moment.</p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <button onClick={reset} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-fg px-5 text-sm font-medium text-bg active:scale-95">
          <RefreshCw className="size-4" /> Try again
        </button>
        <Link href="/radar?feed=preipo" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm hover:bg-border">
          Back to Pre-IPO
        </Link>
      </div>
    </div>
  );
}
