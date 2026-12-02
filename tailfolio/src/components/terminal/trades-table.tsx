"use client";

import { useEffect, useMemo, useRef } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { formatClock, formatCompactNumber, formatCompactUsd, formatTokenPrice, shortAddress } from "@/lib/format";
import type { TerminalPrefs } from "@/lib/use-terminal-prefs";
import type { Trade } from "@/lib/types";

const SIZES: { label: string; value: number }[] = [
  { label: "Any size", value: 0 },
  { label: "$100+", value: 100 },
  { label: "$1K+", value: 1000 },
  { label: "$10K+", value: 10_000 },
];
const SIDES: { label: string; value: TerminalPrefs["side"] }[] = [
  { label: "All", value: "all" },
  { label: "Buys", value: "buy" },
  { label: "Sells", value: "sell" },
];

const chip = (active: boolean) =>
  `inline-flex h-10 shrink-0 items-center rounded-lg border px-3 text-xs font-medium transition active:scale-95 sm:h-8 ${
    active ? "border-transparent bg-fg text-bg" : "border-border text-muted hover:bg-border hover:text-fg"
  }`;

interface Props {
  trades: Trade[] | undefined;
  error: string | null;
  side: TerminalPrefs["side"];
  minUsd: number;
  onSide: (s: TerminalPrefs["side"]) => void;
  onMinUsd: (n: number) => void;
  onRetry: () => void;
}

export function TradesTable({ trades, error, side, minUsd, onSide, onMinUsd, onRetry }: Props) {
  const rows = useMemo(() => (trades ?? []).filter((t) => (side === "all" || t.side === side) && t.volumeUsd >= minUsd), [trades, side, minUsd]);

  // Highlight rows that arrived since the previous refresh (not on the very first load).
  const seen = useRef<Set<string> | null>(null);
  const fresh = useMemo(() => {
    if (!trades || !seen.current) return new Set<string>();
    return new Set(trades.filter((t) => !seen.current!.has(t.id)).map((t) => t.id));
  }, [trades]);
  useEffect(() => {
    if (trades) seen.current = new Set(trades.map((t) => t.id));
  }, [trades]);

  const buyVol = rows.reduce((s, t) => s + (t.side === "buy" ? t.volumeUsd : 0), 0);
  const sellVol = rows.reduce((s, t) => s + (t.side === "sell" ? t.volumeUsd : 0), 0);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {SIDES.map((s) => (
          <button key={s.value} type="button" aria-pressed={side === s.value} onClick={() => onSide(s.value)} className={chip(side === s.value)}>
            {s.label}
          </button>
        ))}
        <span className="mx-1 w-px shrink-0 self-stretch bg-border" aria-hidden />
        {SIZES.map((s) => (
          <button key={s.value} type="button" aria-pressed={minUsd === s.value} onClick={() => onMinUsd(s.value)} className={chip(minUsd === s.value)}>
            {s.label}
          </button>
        ))}
      </div>

      {trades && rows.length > 0 && (
        <p className="mt-2 text-xs tabular-nums text-muted">
          {rows.length} trades · <span className="text-emerald-400">{formatCompactUsd(buyVol)} bought</span> ·{" "}
          <span className="text-rose-400">{formatCompactUsd(sellVol)} sold</span>
        </p>
      )}

      <div className="mt-3 overflow-hidden rounded-2xl border border-border">
        <div className="grid grid-cols-[4.25rem_3rem_1fr_1fr_2.5rem] items-center gap-x-2 border-b border-border bg-border/30 px-3 py-2 text-[11px] uppercase tracking-wider text-muted sm:grid-cols-[5rem_3.5rem_1fr_1fr_1fr_6rem_2.5rem]">
          <span>Time</span>
          <span>Side</span>
          <span className="text-right">Price</span>
          <span className="text-right">USD</span>
          <span className="hidden text-right sm:block">Amount</span>
          <span className="hidden text-right sm:block">Wallet</span>
          <span className="sr-only">Transaction</span>
        </div>

        {!trades && !error && <Skeleton />}
        {!trades && error && (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-muted">
            <p>Couldn’t load trades. {error}</p>
            <button type="button" onClick={onRetry} className="inline-flex h-11 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-medium text-bg active:scale-95">
              <RefreshCw className="size-4" /> Retry
            </button>
          </div>
        )}
        {trades && rows.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted">{trades.length === 0 ? "No recent trades on this pool." : "No trades match these filters."}</p>
        )}

        <ul className="max-h-[26rem] divide-y divide-border overflow-y-auto overscroll-contain">
          {rows.map((t) => (
            <li
              key={t.id}
              className={`grid grid-cols-[4.25rem_3rem_1fr_1fr_2.5rem] items-center gap-x-2 px-3 py-2.5 text-xs tabular-nums sm:grid-cols-[5rem_3.5rem_1fr_1fr_1fr_6rem_2.5rem] ${
                fresh.has(t.id) ? "trade-new" : ""
              }`}
            >
              <span className="text-muted">{formatClock(t.t)}</span>
              <span className={`font-medium ${t.side === "buy" ? "text-emerald-400" : "text-rose-400"}`}>{t.side === "buy" ? "Buy" : "Sell"}</span>
              <span className="text-right">{formatTokenPrice(t.priceUsd)}</span>
              <span className="text-right font-medium">{formatCompactUsd(t.volumeUsd)}</span>
              <span className="hidden text-right text-muted sm:block">{formatCompactNumber(t.amount)}</span>
              <a
                href={`https://solscan.io/account/${t.wallet}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden text-right text-muted hover:text-fg hover:underline sm:block"
              >
                {shortAddress(t.wallet)}
              </a>
              <a
                href={`https://solscan.io/tx/${t.tx}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View transaction on Solscan"
                className="-my-2 grid h-10 place-items-center text-muted transition hover:text-fg active:scale-90"
              >
                <ExternalLink className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div aria-busy className="divide-y divide-border">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 px-3 py-3" style={{ animationDelay: `${i * 40}ms` }}>
          <div className="h-3 w-14 rounded bg-border" />
          <div className="h-3 w-8 rounded bg-border" />
          <div className="h-3 flex-1 rounded bg-border/70" />
          <div className="h-3 w-14 rounded bg-border" />
        </div>
      ))}
    </div>
  );
}
