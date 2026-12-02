"use client";

import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";

export default function TokenError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface/80 px-6 py-12 text-center backdrop-blur">
      <span className="mx-auto grid size-14 place-items-center rounded-full border border-border bg-bg/40">
        <WifiOff className="size-6 text-muted" />
      </span>
      <h1 className="mt-5 text-lg font-semibold tracking-tight">We couldn’t load this token</h1>
      <p className="mt-2 text-pretty text-sm text-muted">
        CoinGecko didn’t respond. This is usually a short rate limit or a network hiccup, so wait a few seconds and try again.
      </p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <button onClick={reset} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-fg px-5 text-sm font-medium text-bg">
          <RefreshCw className="size-4" /> Try again
        </button>
        <Link href="/radar" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm hover:bg-border">
          Back to Radar
        </Link>
      </div>
    </div>
  );
}
