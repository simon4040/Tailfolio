"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bell, Check, ExternalLink, Share2, Star } from "lucide-react";
import { SetAlertDialog } from "@/components/alerts/set-alert-dialog";
import { TokenTerminal } from "@/components/terminal/terminal";
import { ChangePill, TokenLogo } from "@/components/tokens/token-card";
import { TokenPriceChart } from "@/components/token/token-price-chart";
import { formatCompactNumber, formatCompactOrDash, formatTokenPrice } from "@/lib/format";
import type { RadarToken, TokenDetail } from "@/lib/types";
import { useAlerts } from "@/lib/use-alerts";
import { useWatchlist } from "@/lib/use-watchlist";

export function TokenDetailView({ token }: { token: TokenDetail }) {
  const watchlist = useWatchlist();
  const [copied, setCopied] = useState(false);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [alertFor, setAlertFor] = useState<RadarToken | null>(null);
  const alerts = useAlerts();
  const price = livePrice ?? token.priceUsd;

  // Shape the watchlist expects (same record Radar saves).
  const watchItem = useMemo<RadarToken | null>(
    () =>
      token.mint
        ? {
            mint: token.mint,
            symbol: token.symbol.toUpperCase(),
            name: token.name,
            logo: token.logo,
            priceUsd: price,
            change24h: token.change24h,
            volume24h: token.volume24hUsd ?? 0,
            liquidityUsd: token.liquidityUsd ?? 0,
            marketCapUsd: token.marketCapUsd ?? token.fdvUsd,
            createdAt: null,
            poolAddress: token.poolAddress,
          }
        : null,
    [token, price],
  );
  const watched = !!token.mint && watchlist.ready && watchlist.has(token.mint);

  async function share() {
    const url = window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: `${token.name} on Tailfolio`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* share sheet dismissed or clipboard unavailable */
    }
  }

  const symbol = token.symbol.toUpperCase();

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/radar" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-muted hover:bg-border hover:text-fg">
          <ArrowLeft className="size-4" /> Radar
        </Link>
        <Link href="/watchlist" className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-muted hover:bg-border hover:text-fg">
          Watchlist
        </Link>
      </nav>

      <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
        <div className="flex items-center gap-3">
          <TokenLogo src={token.logo} symbol={symbol} size={56} />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold leading-tight tracking-tight">{token.name}</h1>
            <p className="text-sm text-muted">{symbol}</p>
          </div>
        </div>

        <p className="mt-5 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{formatTokenPrice(price)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
          <span className="inline-flex items-center gap-2">
            24h <ChangePill value={token.change24h} />
          </span>
          <span className="inline-flex items-center gap-2">
            7d <ChangePill value={token.change7d} />
          </span>
        </div>

        {/* Mobile: watchlist, then Alert + Share, then GeckoTerminal, each on its own row. Desktop: one row. */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          {watchItem && (
            <button
              type="button"
              onClick={() => watchlist.toggle(watchItem)}
              aria-pressed={watched}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors sm:w-auto ${
                watched ? "border border-amber-300/30 bg-amber-300/10 text-amber-300" : "bg-fg text-bg hover:opacity-90"
              }`}
            >
              <Star className={`size-4 ${watched ? "fill-current" : ""}`} />
              {watched ? "Remove from watchlist" : "Add to watchlist"}
            </button>
          )}
          {watchItem && (
            <button
              type="button"
              onClick={() => setAlertFor(watchItem)}
              aria-label="Set price alert"
              className={`relative inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border px-4 text-sm transition active:scale-95 sm:flex-none ${
                alerts.activeCount(watchItem.mint) > 0 ? "border-amber-300/30 bg-amber-300/10 text-amber-300" : "border-border hover:bg-border"
              }`}
            >
              <Bell className={`size-4 ${alerts.activeCount(watchItem.mint) > 0 ? "fill-current" : ""}`} />
              Alert{alerts.activeCount(watchItem.mint) > 0 ? ` (${alerts.activeCount(watchItem.mint)})` : ""}
            </button>
          )}
          <button
            type="button"
            onClick={() => void share()}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm transition hover:bg-border active:scale-95 sm:flex-none"
          >
            {copied ? <Check className="size-4 text-emerald-400" /> : <Share2 className="size-4" />}
            {copied ? "Link copied" : "Share"}
          </button>
          {token.geckoTerminalUrl && (
            <a
              href={token.geckoTerminalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open in GeckoTerminal"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm transition hover:bg-border active:scale-95 sm:w-auto"
            >
              <ExternalLink className="size-4 shrink-0" />
              Open in GeckoTerminal
            </a>
          )}
        </div>
      </section>

      {token.mint ? (
        <TokenTerminal mint={token.mint} initialPool={token.poolAddress} onPrice={setLivePrice} fallback={<TokenPriceChart charts={token.charts} />} />
      ) : (
        <TokenPriceChart charts={token.charts} />
      )}

      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
        <Stat label="Market cap" value={formatCompactOrDash(token.marketCapUsd)} />
        <Stat label="Volume 24h" value={formatCompactOrDash(token.volume24hUsd)} />
        <Stat label="Liquidity" value={formatCompactOrDash(token.liquidityUsd)} />
        <Stat label="Fully diluted" value={formatCompactOrDash(token.fdvUsd)} />
        <Stat label="Circulating supply" value={formatCompactNumber(token.circulatingSupply)} />
        <Stat label="Total supply" value={formatCompactNumber(token.totalSupply)} />
      </dl>

      {token.description && (
        <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
          <h2 className="text-sm font-medium">About {token.name}</h2>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted">{token.description}</p>
        </section>
      )}

      <SetAlertDialog token={alertFor} onClose={() => setAlertFor(null)} />

      <p className="pt-1 text-center text-xs text-muted">Powered by CoinGecko</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const empty = value === "N/A";
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-surface/70 px-3.5 py-3 sm:px-4">
      <dt className="truncate text-[11px] uppercase tracking-wider text-muted">{label}</dt>
      <dd className={`mt-1 truncate text-lg font-semibold tabular-nums ${empty ? "text-muted" : ""}`}>{value}</dd>
    </div>
  );
}
