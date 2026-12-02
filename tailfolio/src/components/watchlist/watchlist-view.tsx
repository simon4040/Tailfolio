"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Radar, RefreshCw, Star } from "lucide-react";
import { useWatchlist } from "@/lib/use-watchlist";
import type { RadarToken } from "@/lib/types";
import { useAlerts } from "@/lib/use-alerts";
import { AlertsPanel } from "@/components/alerts/alerts-panel";
import { SetAlertDialog } from "@/components/alerts/set-alert-dialog";
import { TOKEN_GRID, TokenCard, TokenCardSkeleton } from "@/components/tokens/token-card";

const REFRESH_MS = 30_000;

export function WatchlistView() {
  const { items, ready, remove } = useWatchlist();
  const [live, setLive] = useState<Map<string, RadarToken>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [alertToken, setAlertToken] = useState<RadarToken | null>(null);
  const { activeCount } = useAlerts();
  const mintsKey = useMemo(() => items.map((i) => i.mint).join(","), [items]);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (!mintsKey) return;
      try {
        const res = await fetch(`/api/tokens?mints=${mintsKey}`, { signal });
        const json = (await res.json()) as { tokens: RadarToken[] } | { error: string };
        if (!res.ok || "error" in json) throw new Error("error" in json ? json.error : "Request failed");
        setLive(new Map(json.tokens.map((t) => [t.mint, t])));
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      }
    },
    [mintsKey],
  );

  useEffect(() => {
    if (!mintsKey) return;
    const ctrl = new AbortController();
    void refresh(ctrl.signal);
    const id = setInterval(() => void refresh(ctrl.signal), REFRESH_MS);
    return () => {
      ctrl.abort();
      clearInterval(id);
    };
  }, [mintsKey, refresh]);

  // Saved snapshot renders instantly; live data overrides it once loaded.
  const tokens = useMemo(
    () =>
      items.map((item) => {
        const fresh = live.get(item.mint);
        return fresh ? { ...item, ...fresh, logo: fresh.logo ?? item.logo, change24h: fresh.change24h ?? item.change24h } : item;
      }),
    [items, live],
  );

  return (
    <div className="space-y-5">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Watchlist</h1>
          <p className="mt-1 text-sm text-muted">{ready ? (items.length === 0 ? "Tokens you save will live here." : `${items.length} saved ${items.length === 1 ? "token" : "tokens"} · live prices`) : "\u00A0"}</p>
        </div>
        <Link href="/radar" className="hidden h-9 items-center gap-2 rounded-xl border border-border px-3 text-sm hover:bg-border sm:inline-flex">
          <Radar className="size-4" /> Find more
        </Link>
      </header>

      {error && items.length > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-sm">
          <span className="text-amber-200/90">Couldn’t refresh prices — showing last saved data.</span>
          <button onClick={() => void refresh()} className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline">
            <RefreshCw className="size-3.5" /> Retry
          </button>
        </div>
      )}

      {!ready ? (
        <div className={TOKEN_GRID} aria-busy>
          {Array.from({ length: 3 }, (_, i) => (
            <TokenCardSkeleton key={i} delay={i * 70} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyWatchlist />
      ) : (
        <div className={TOKEN_GRID}>
          {tokens.map((t, i) => (
            <TokenCard key={t.mint} token={t} index={i} variant="watchlist" onAction={(tok) => remove(tok.mint)} onAlert={setAlertToken} alertCount={activeCount(t.mint)} />
          ))}
        </div>
      )}

      {ready && <AlertsPanel />}
      <SetAlertDialog token={alertToken} onClose={() => setAlertToken(null)} />
    </div>
  );
}

function EmptyWatchlist() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-md rounded-3xl border border-dashed border-border bg-surface/40 px-6 py-16 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl border border-border bg-surface">
        <Star className="size-6 text-amber-300" />
      </span>
      <p className="mt-5 text-lg font-medium">Your watchlist is empty</p>
      <p className="mt-2 text-sm text-muted">Tap “Watch” on any token in the Radar to track it here with live price, volume and liquidity.</p>
      <Link href="/radar" className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-medium text-bg">
        <Radar className="size-4" /> Open Radar
      </Link>
    </motion.div>
  );
}
