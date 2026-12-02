"use client";

import { ExternalLink } from "lucide-react";
import { formatCompactOrDash, formatPct } from "@/lib/format";
import type { PoolSummary } from "@/lib/types";

interface Props {
  pools: PoolSummary[] | undefined;
  selected: string | null;
  onSelect: (address: string) => void;
  /** Called on hover or press so the chart data can be fetched before the click lands */
  onWarm?: (address: string) => void;
}

export function PoolsList({ pools, selected, onSelect, onWarm }: Props) {
  if (!pools) return <ListSkeleton />;
  if (pools.length === 0) return <p className="py-10 text-center text-sm text-muted">No pools found for this token.</p>;

  return (
    <ul className="space-y-2" aria-label="Pools">
      {pools.map((p) => {
        const active = p.address === selected;
        const change = p.change.h24;
        const txns = p.txns.h24;
        return (
          <li key={p.address} className="flex items-stretch gap-2">
            <button
              type="button"
              onClick={() => onSelect(p.address)}
              onPointerEnter={() => onWarm?.(p.address)}
              onPointerDown={() => onWarm?.(p.address)}
              aria-pressed={active}
              className={`min-w-0 flex-1 rounded-2xl border px-3.5 py-3 text-left transition active:scale-[0.99] ${
                active ? "border-fg/40 bg-border/60" : "border-border bg-bg/30 hover:bg-border/40"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium">{p.name}</span>
                  {p.dex && <span className="shrink-0 rounded-full bg-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted">{p.dex}</span>}
                </div>
                {change != null && <span className={`shrink-0 text-xs font-medium tabular-nums ${change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(change)}</span>}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] text-muted">
                <span>
                  Liq <b className="font-medium tabular-nums text-fg">{formatCompactOrDash(p.liquidityUsd)}</b>
                </span>
                <span>
                  Vol <b className="font-medium tabular-nums text-fg">{formatCompactOrDash(p.volume24h)}</b>
                </span>
                <span>
                  Txns <b className="font-medium tabular-nums text-fg">{txns ? (txns.buys + txns.sells).toLocaleString("en-US") : "N/A"}</b>
                </span>
              </div>
            </button>
            <a
              href={`https://www.geckoterminal.com/solana/pools/${p.address}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${p.name} on GeckoTerminal`}
              className="grid w-11 shrink-0 place-items-center rounded-2xl border border-border text-muted transition hover:bg-border hover:text-fg active:scale-95"
            >
              <ExternalLink className="size-4" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-2" aria-busy>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-[78px] animate-pulse rounded-2xl border border-border bg-border/30" />
      ))}
    </div>
  );
}
