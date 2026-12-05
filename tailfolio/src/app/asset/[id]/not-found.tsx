import Link from "next/link";
import { SearchX } from "lucide-react";

export default function AssetNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface/80 px-6 py-12 text-center backdrop-blur">
      <span className="mx-auto grid size-14 place-items-center rounded-full border border-border bg-bg/40">
        <SearchX className="size-6 text-muted" />
      </span>
      <h1 className="mt-5 text-lg font-semibold tracking-tight">Asset not found</h1>
      <p className="mt-2 text-pretty text-sm text-muted">We couldn’t find this tokenized asset on CoinGecko. Pick a company from the Pre-IPO list instead.</p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
        <Link href="/radar?feed=preipo" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-fg px-5 text-sm font-medium text-bg">
          Browse Pre-IPO
        </Link>
        <Link href="/radar" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 text-sm hover:bg-border">
          Open Radar
        </Link>
      </div>
    </div>
  );
}
