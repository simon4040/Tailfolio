"use client";

import { useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, GitCompareArrows, Info, Layers, ShieldQuestion } from "lucide-react";
import { RISK_UI } from "@/components/portfolio/health-card";
import { BackLink } from "@/components/token/back-link";
import { ChangePill, TokenLogo, WatchButton } from "@/components/tokens/token-card";
import { formatCompactOrDash, formatPct, formatTokenPrice } from "@/lib/format";
import type { RiskReport } from "@/lib/risk";
import type { RadarToken, RwaAsset, RwaTokenRow } from "@/lib/types";
import { useApiMany } from "@/lib/use-api";
import { useWatchlist } from "@/lib/use-watchlist";

const TYPE_LABEL = { stock: "Stock", etf: "ETF", commodity: "Commodity" } as const;

const toWatchToken = (r: RwaTokenRow): RadarToken => ({
  mint: r.token.mint as string,
  symbol: r.token.symbol,
  name: r.token.name,
  logo: null,
  priceUsd: r.priceUsd ?? 0,
  change24h: r.change24h,
  volume24h: r.volume24hUsd ?? 0,
  liquidityUsd: r.liquidityUsd ?? 0,
  marketCapUsd: r.marketCapUsd,
  createdAt: null,
  poolAddress: null,
});

export function AssetView({ asset, rows }: { asset: RwaAsset; rows: RwaTokenRow[] }) {
  const { has, toggle } = useWatchlist();
  const preIpo = /\(pre-ipo\)/i.test(asset.name);
  const name = asset.name.replace(/\s*\(pre-ipo\)\s*/i, "").trim() || asset.name;

  const sorted = useMemo(() => [...rows].sort((a, b) => (b.liquidityUsd ?? -1) - (a.liquidityUsd ?? -1)), [rows]);
  const riskUrls = sorted.map((r) => `/api/risk?mint=${r.token.mint}`);
  const risk = useApiMany<{ report: RiskReport }>(riskUrls);

  const deepest = sorted.find((r) => (r.liquidityUsd ?? 0) > 0)?.token.id;
  const mostTraded = [...sorted].sort((a, b) => (b.volume24hUsd ?? -1) - (a.volume24hUsd ?? -1))[0]?.token.id;

  const gap = useMemo(() => {
    const priced = rows.filter((r) => (r.priceUsd ?? 0) > 0);
    if (priced.length < 2) return null;
    const byPrice = [...priced].sort((a, b) => (a.priceUsd as number) - (b.priceUsd as number));
    const low = byPrice[0] as RwaTokenRow;
    const high = byPrice[byPrice.length - 1] as RwaTokenRow;
    return { pct: ((high.priceUsd as number) / (low.priceUsd as number) - 1) * 100, low, high };
  }, [rows]);

  const otherNetworks = asset.tokens.filter((t) => !t.mint);
  const compareMints = sorted.slice(0, 4).map((r) => r.token.mint);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <BackLink fallback="/radar?feed=preipo" />
        <Link href="/radar?feed=preipo" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm text-muted transition hover:text-fg">
          Pre-IPO
        </Link>
      </div>

      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
        <div className="flex items-center gap-3">
          <TokenLogo src={asset.logo} symbol={name} size={56} />
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <span>{asset.symbol}</span>
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide">{preIpo ? "Pre-IPO" : TYPE_LABEL[asset.assetType]}</span>
              <span>
                {asset.tokens.length} {asset.tokens.length === 1 ? "token" : "tokens"} · {rows.length} on Solana
              </span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-2">
          <p className="text-4xl font-semibold tracking-tight tabular-nums">{asset.priceUsd == null ? "N/A" : formatTokenPrice(asset.priceUsd)}</p>
          <ChangePill value={asset.change24h} />
          {asset.change7d != null && <span className={`text-sm tabular-nums ${asset.change7d >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(asset.change7d)} 7d</span>}
        </div>
        <p className="mt-1 text-xs text-muted">Combined price across every issuer’s token</p>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Market cap" value={formatCompactOrDash(asset.marketCapUsd)} />
          <Stat label="Volume 24h" value={formatCompactOrDash(asset.volume24hUsd)} />
          {asset.perpsVolume24h != null && <Stat label="Perps volume 24h" value={formatCompactOrDash(asset.perpsVolume24h)} />}
          {asset.perpsOpenInterest != null && <Stat label="Perps open interest" value={formatCompactOrDash(asset.perpsOpenInterest)} />}
        </dl>
      </motion.section>

      {gap && (
        <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5" aria-label="Price gap between issuers">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#9945ff]/30 to-[#14f195]/30">
              <Layers className="size-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight">
                {gap.pct < 1 ? "Issuers are priced within " : "Prices differ by "}
                <span className="tabular-nums">{gap.pct < 1 ? `${gap.pct.toFixed(2)}%` : `${gap.pct.toFixed(1)}%`}</span>
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted text-pretty">
                {gap.pct < 1 ? (
                  <>All {rows.length} Solana tokens trade at nearly the same price.</>
                ) : (
                  <>
                    <span className="text-fg">{gap.low.token.issuer ?? gap.low.token.symbol}</span> is the lowest at {formatTokenPrice(gap.low.priceUsd as number)} and <span className="text-fg">{gap.high.token.issuer ?? gap.high.token.symbol}</span> the highest at {formatTokenPrice(gap.high.priceUsd as number)}.
                  </>
                )}{" "}
                Tokens can represent different amounts of the underlying asset, so a gap is not automatically an opportunity.
              </p>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <h2 className="text-lg font-semibold tracking-tight">Tokens on Solana</h2>
        {compareMints.length >= 2 && (
          <Link
            href={`/compare?tokens=${compareMints.join(",")}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium transition hover:bg-border active:scale-95"
          >
            <GitCompareArrows className="size-4" />
            Compare on one chart
          </Link>
        )}
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border px-6 py-14 text-center">
          <ShieldQuestion className="mx-auto size-8 text-muted" />
          <p className="mt-4 font-medium">No Solana tokens for this asset</p>
          <p className="mt-1 text-sm text-muted">Its tokens live on other networks, listed below.</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {sorted.map((r, i) => {
            const level = risk.get(riskUrls[i] as string)?.report.level;
            const ui = level ? RISK_UI[level] : null;
            const watched = has(r.token.mint as string);
            return (
              <motion.article
                key={r.token.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i, 8) * 0.04 }}
                className="flex flex-col rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur"
              >
                <header className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold leading-tight">{r.token.issuer ?? r.token.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {r.token.symbol} · {r.token.name}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.token.id === deepest && <Badge tone="good">Deepest liquidity</Badge>}
                      {r.token.id === mostTraded && sorted.length > 1 && <Badge tone="info">Most traded</Badge>}
                    </div>
                  </div>
                  <WatchButton variant="radar" watched={watched} onClick={() => toggle(toWatchToken(r))} symbol={r.token.symbol} />
                </header>

                <div className="mt-4 flex items-end justify-between gap-2">
                  <p className="text-2xl font-semibold tracking-tight tabular-nums">{r.priceUsd == null ? "N/A" : formatTokenPrice(r.priceUsd)}</p>
                  <ChangePill value={r.change24h} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4">
                  <Stat label="Liquidity" value={formatCompactOrDash(r.liquidityUsd)} />
                  <Stat label="Volume 24h" value={formatCompactOrDash(r.volume24hUsd)} />
                  <Stat label="Mkt cap" value={formatCompactOrDash(r.marketCapUsd)} />
                  <Stat label="7d" value={r.change7d == null ? "N/A" : formatPct(r.change7d)} tone={r.change7d == null ? undefined : r.change7d >= 0 ? "up" : "down"} />
                </dl>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
                  {ui ? (
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${ui.cls}`}>
                      <ui.Icon className="size-3.5" />
                      {ui.label}
                    </span>
                  ) : (
                    <span className="h-6 w-28 animate-pulse rounded-full bg-border/70" aria-label="Running risk check" />
                  )}
                  <Link href={`/token/${r.token.mint}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-medium transition hover:bg-border active:scale-95">
                    Open token <ArrowRight className="size-4" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {otherNetworks.length > 0 && (
        <section className="rounded-3xl border border-border bg-surface/60 p-4 sm:p-5" aria-label="Tokens on other networks">
          <h2 className="text-sm font-semibold tracking-tight">Also tokenized on other networks</h2>
          <ul className="mt-3 divide-y divide-border text-sm">
            {otherNetworks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{t.issuer ?? t.name}</span>
                  <span className="text-muted"> · {t.symbol}</span>
                </span>
                <span className="shrink-0 text-xs text-muted">{t.networks.length ? <span className="capitalize">{t.networks.join(", ").replace(/-/g, " ")}</span> : "Network not listed"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex gap-3 rounded-2xl border border-border bg-surface/70 p-3.5 text-xs leading-relaxed text-muted backdrop-blur">
        <Info className="mt-0.5 size-4 shrink-0 text-accent" />
        <p className="text-pretty">
          Tokenized assets follow the price of a real-world asset but are not the asset itself, and availability depends on your region. Prices here come from trading in the tokens, not from the underlying market. This is information, not financial advice.
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "up" | "down" }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-bg/40 px-3 py-2.5">
      <dt className="text-[11px] uppercase tracking-wider text-muted">{label}</dt>
      <dd className={`mt-0.5 truncate text-sm font-semibold tabular-nums ${tone === "up" ? "text-emerald-400" : tone === "down" ? "text-rose-400" : ""}`}>{value}</dd>
    </div>
  );
}

function Badge({ tone, children }: { tone: "good" | "info"; children: React.ReactNode }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${tone === "good" ? "bg-emerald-400/10 text-emerald-300" : "bg-sky-400/10 text-sky-300"}`}>{children}</span>
  );
}
