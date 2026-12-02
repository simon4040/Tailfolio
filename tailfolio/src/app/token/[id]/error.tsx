"use client";

import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";

export default function TokenError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface/80 py-14 text-center backdrop-blur">
      <WifiOff className="mx-auto size-8 text-muted" />
      <p className="mt-4 font-medium">Couldn’t load this token</p>
      <p className="mt-2 px-6 text-sm text-muted">CoinGecko didn’t respond. It may be rate-limiting requests, so give it a few seconds and try again.</p>
      <div className="mt-6 flex items-center justify-center gap-2">
        <button onClick={reset} className="inline-flex h-11 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-medium text-bg">
          <RefreshCw className="size-4" /> Try again
        </button>
        <Link href="/radar" className="inline-flex h-11 items-center rounded-xl border border-border px-4 text-sm hover:bg-border">
          Back to Radar
        </Link>
      </div>
    </div>
  );
}
