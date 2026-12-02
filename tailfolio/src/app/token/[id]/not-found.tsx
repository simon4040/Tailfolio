import Link from "next/link";
import { SearchX } from "lucide-react";

export default function TokenNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface/80 py-14 text-center backdrop-blur">
      <SearchX className="mx-auto size-8 text-muted" />
      <p className="mt-4 font-medium">Token not found</p>
      <p className="mt-2 px-6 text-sm text-muted">We couldn’t find this token on CoinGecko. Check the id or mint address, or pick one from Radar.</p>
      <Link href="/radar" className="mx-auto mt-6 inline-flex h-11 items-center rounded-xl bg-fg px-4 text-sm font-medium text-bg">
        Browse Radar
      </Link>
    </div>
  );
}
