"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ExternalLink, Share2, Star } from "lucide-react";
import { ChangePill, TokenLogo } from "@/components/tokens/token-card";
import { TokenPriceChart } from "@/components/token/token-price-chart";
import { formatCompactNumber, formatCompactOrDash, formatTokenPrice } from "@/lib/format";
import type { RadarToken, TokenDetail } from "@/lib/types";
import { useWatchlist } from "@/lib/use-watchlist";

export function TokenDetailView({ token }: { token: TokenDetail }) {
  const watchlist = useWatchlist();
  const [copied, setCopied] = useState(false);

  // Shape the watchlist expects (same record Radar saves).
  const watchItem = useMemo<RadarToken | null>(
    () =>
      token.mint
        ? {
            mint: token.mint,
            symbol: token.symbol.toUpperCase(),
            name: token.name,
            logo: token.logo,
            priceUsd: token.priceUsd,
            change24h: token.change24h,
            volume24h: token.volume24hUsd ?? 0,
            liquidityUsd: token.liquidityUsd ?? 0,
            marketCapUsd: token.marketCapUsd ?? token.fdvUsd,
            createdAt: null,
            poolAddress: token.poolAddress,
          }
        : null,
    [token],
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
    <div className="mx-auto max-w-3xl space-y-4">
      <nav className="flex items-center gap-2 text-sm">
        <Link href="/radar" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-muted hover:bg-border hover:text-fg">
          <ArrowLeft className="size-4" /> Radar
        </Link>
        <Link href="/watchlist" className="inline-flex h-9 items-center rounded-lg px-2 text-muted hover:bg-border hover:text-fg">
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

        <p className="mt-5 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{formatTokenPrice(token.priceUsd)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            24h <ChangePill value={token.change24h} />
          </span>
          <span className="inline-flex items-center gap-1.5">
            7d <ChangePill value={token.change7d} />
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {watchItem && (
            <button
              type="button"
              onClick={() => watchlist.toggle(watchItem)}
              aria-pressed={watched}
              className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors ${
                watched ? "border border-amber-300/30 bg-amber-300/10 text-amber-300" : "bg-fg text-bg hover:opacity-90"
              }`}
            >
              <Star className={`size-4 ${watched ? "fill-current" : ""}`} />
              {watched ? "Remove from watchlist" : "Add to watchlist"}
            </button>
          )}
          {token.geckoTerminalUrl && (
            <a
              href={token.geckoTerminalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm hover:bg-border"
            >
              <ExternalLink className="size-4" /> Open in GeckoTerminal
            </a>
          )}
          <button
            type="button"
            onClick={() => void share()}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm hover:bg-border"
          >
            {copied ? <Check className="size-4 text-emerald-400" /> : <Share2 className="size-4" />}
            {copied ? "Link copied" : "Share"}
          </button>
        </div>
      </section>

      <TokenPriceChart charts={token.charts} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Market cap" value={formatCompactOrDash(token.marketCapUsd)} />
        <Stat label="Volume 24h" value={formatCompactOrDash(token.volume24hUsd)} />
        <Stat label="Liquidity" value={formatCompactOrDash(token.liquidityUsd)} />
        <Stat label="Fully diluted value" value={formatCompactOrDash(token.fdvUsd)} />
        <Stat label="Circulating supply" value={formatCompactNumber(token.circulatingSupply)} />
        <Stat label="Total supply" value={formatCompactNumber(token.totalSupply)} />
      </dl>

      {token.description && (
        <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
          <h2 className="text-sm font-medium">About {token.name}</h2>
          <p className="mt-2 text-pretty text-sm leading-relaxed text-muted">{token.description}</p>
        </section>
      )}

      <p className="pt-1 text-center text-xs text-muted">Powered by CoinGecko</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface/70 p-3.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-base font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
