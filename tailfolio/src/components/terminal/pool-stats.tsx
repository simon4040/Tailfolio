"use client";

import { formatAge, formatCompactOrDash, formatPct } from "@/lib/format";
import { POOL_WINDOWS, type PoolSummary, type PoolWindow } from "@/lib/types";

const LABEL: Record<PoolWindow, string> = { m5: "5m", h1: "1h", h6: "6h", h24: "24h" };

interface Props {
  pool: PoolSummary | undefined;
  window: PoolWindow;
  onWindow: (w: PoolWindow) => void;
}

export function PoolStats({ pool, window, onWindow }: Props) {
  const txns = pool?.txns[window] ?? null;
  const total = txns ? txns.buys + txns.sells : 0;
  const buyPct = total > 0 && txns ? (txns.buys / total) * 100 : null;
  const change = pool?.change[window] ?? null;

  return (
    <div className="rounded-2xl border border-border bg-bg/30 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] uppercase tracking-wider text-muted">Pool activity</p>
        <div className="flex rounded-lg border border-border p-0.5" role="tablist" aria-label="Activity window">
          {POOL_WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              role="tab"
              aria-selected={window === w}
              onClick={() => onWindow(w)}
              className={`h-9 min-w-11 rounded-md px-2.5 text-xs font-medium transition active:scale-95 sm:h-7 sm:min-w-9 ${
                window === w ? "bg-fg text-bg" : "text-muted hover:text-fg"
              }`}
            >
              {LABEL[w]}
            </button>
          ))}
        </div>
      </div>

      {/* Buy / sell pressure */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <span className="text-emerald-400">{txns ? `${txns.buys.toLocaleString("en-US")} buys` : "N/A"}</span>
          <span className="text-muted">{buyPct != null ? `${buyPct.toFixed(0)}% buy pressure` : "No activity"}</span>
          <span className="text-rose-400">{txns ? `${txns.sells.toLocaleString("en-US")} sells` : "N/A"}</span>
        </div>
        <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-border">
          {buyPct != null && (
            <>
              <div className="bg-emerald-400 transition-[width] duration-500" style={{ width: `${buyPct}%` }} />
              <div className="flex-1 bg-rose-400" />
            </>
          )}
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:grid-cols-4">
        <Item label={`Change ${LABEL[window]}`} value={change == null ? "N/A" : formatPct(change)} tone={change == null ? undefined : change >= 0 ? "up" : "down"} />
        <Item label="Buyers / sellers" value={txns ? `${txns.buyers.toLocaleString("en-US")} / ${txns.sellers.toLocaleString("en-US")}` : "N/A"} />
        <Item label="Liquidity" value={formatCompactOrDash(pool?.liquidityUsd)} />
        <Item label="Volume 24h" value={formatCompactOrDash(pool?.volume24h)} />
      </dl>
      {pool?.createdAt && <p className="mt-2.5 text-[11px] text-muted">Pool age {formatAge(pool.createdAt)}</p>}
    </div>
  );
}

function Item({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-muted">{label}</dt>
      <dd className={`mt-0.5 truncate text-sm font-medium tabular-nums ${tone === "up" ? "text-emerald-400" : tone === "down" ? "text-rose-400" : ""}`}>{value}</dd>
    </div>
  );
}
