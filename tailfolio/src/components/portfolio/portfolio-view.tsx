"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useWallet } from "@solana/wallet-adapter-react";
import { AnimatePresence, motion } from "framer-motion";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { ArrowDownRight, ArrowUpRight, RefreshCw, Search, Share2, Sparkles, Star } from "lucide-react";
import { WalletButton } from "@/components/wallet-button";
import { formatAmount, formatPct, formatPrice, formatUsd } from "@/lib/format";
import type { Holding, PortfolioResponse, RadarToken } from "@/lib/types"; // RadarToken: watchlist snapshots
import { useWatchlist } from "@/lib/use-watchlist";
import { ShareDialog } from "@/components/share/share-dialog";
import { PerformanceChart } from "./performance-chart";
import { usePortfolio } from "./use-portfolio";

const COLORS = ["#9945ff", "#14f195", "#38bdf8", "#f472b6", "#fbbf24", "#a3e635"];
const OTHER = "#52525b";

export function PortfolioView() {
  const { publicKey } = useWallet();
  const address = publicKey?.toBase58() ?? null;
  const { data, error, loading, retry } = usePortfolio(address);

  if (!address) return <ConnectHero />;
  if (error && !data) return <ErrorState message={error} onRetry={retry} />;
  if (loading || !data) return <PortfolioSkeleton />;
  if (data.holdings.length === 0) return <EmptyWallet />;

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-6">
      <Summary data={data} />
      <HoldingsList holdings={data.holdings} total={data.totalUsd} />
    </motion.div>
  );
}

function Change({ pct, className = "" }: { pct: number | null; className?: string }) {
  if (pct == null) return <span className={`text-muted ${className}`}>N/A</span>;
  const up = pct >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 tabular-nums ${up ? "text-emerald-400" : "text-rose-400"} ${className}`}>
      <Icon className="size-3.5" />
      {formatPct(pct)}
    </span>
  );
}

function Summary({ data }: { data: PortfolioResponse }) {
  const [shareOpen, setShareOpen] = useState(false);
  const slices = useMemo(() => {
    const top = data.holdings.slice(0, 5).map((h, i) => ({ name: h.symbol, value: h.valueUsd, color: COLORS[i] ?? OTHER }));
    const rest = data.holdings.slice(5).reduce((s, h) => s + h.valueUsd, 0);
    return rest > 0 ? [...top, { name: "Other", value: rest, color: OTHER }] : top;
  }, [data.holdings]);

  return (
    <section className="grid gap-4 md:grid-cols-[1fr_320px]">
      <div className="flex flex-col justify-between rounded-3xl border border-border bg-surface/80 p-6 backdrop-blur">
        <div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Total balance</p>
            <button onClick={() => setShareOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs hover:bg-border">
              <Share2 className="size-3.5" /> Share
            </button>
          </div>
          <p className="mt-2 text-5xl font-semibold tracking-tight tabular-nums">{formatUsd(data.totalUsd)}</p>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <Change pct={data.change24hPct} />
            <span className="text-muted tabular-nums">
              {data.change24hUsd >= 0 ? "+" : "−"}
              {formatUsd(Math.abs(data.change24hUsd))} today
            </span>
          </div>
        </div>
        <div className="mt-6">
          <PerformanceChart address={data.address} />
        </div>
        <p className="mt-4 text-xs text-muted">Live · refreshes every 30s</p>
      </div>

      <div className="relative rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur">
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={slices} dataKey="value" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none" cornerRadius={6}>
                {slices.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {slices.map((s) => (
            <li key={s.name} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 truncate">
                <span className="size-2 rounded-full" style={{ background: s.color }} />
                {s.name}
              </span>
              <span className="text-muted tabular-nums">{((s.value / data.totalUsd) * 100).toFixed(1)}%</span>
            </li>
          ))}
        </ul>
      </div>

      <ShareDialog open={shareOpen} onClose={() => setShareOpen(false)} data={data} />
    </section>
  );
}

type SortKey = "value" | "change";

function HoldingsList({ holdings, total }: { holdings: Holding[]; total: number }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("value");
  const { has, toggle } = useWatchlist();

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? holdings.filter((h) => h.symbol.toLowerCase().includes(q) || h.name.toLowerCase().includes(q)) : holdings;
    return [...filtered].sort((a, b) => (sort === "value" ? b.valueUsd - a.valueUsd : (b.change24h ?? -Infinity) - (a.change24h ?? -Infinity)));
  }, [holdings, query, sort]);

  return (
    <section className="rounded-3xl border border-border bg-surface/80 backdrop-blur">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-medium">Assets <span className="ml-1 text-muted">{holdings.length}</span></h2>
        <div className="flex gap-2">
          <label className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-border px-3 text-sm sm:w-56">
            <Search className="size-4 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tokens" className="w-full bg-transparent outline-none placeholder:text-muted" />
          </label>
          <div className="flex rounded-xl border border-border p-0.5 text-xs">
            {(["value", "change"] as const).map((k) => (
              <button key={k} onClick={() => setSort(k)} className={`rounded-[10px] px-3 capitalize transition-colors ${sort === k ? "bg-border text-fg" : "text-muted"}`}>
                {k === "value" ? "Value" : "24h"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ul className="divide-y divide-border">
        <AnimatePresence initial={false}>
          {rows.map((h) => (
            <motion.li key={h.mint} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-3 px-4 py-3.5">
              <TokenIcon holding={h} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{h.symbol}</p>
                <p className="truncate text-xs text-muted tabular-nums">
                  {formatAmount(h.amount)} · {formatPrice(h.priceUsd)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium tabular-nums">{formatUsd(h.valueUsd)}</p>
                <Change pct={h.change24h} className="text-xs" />
              </div>
              <span className="hidden w-12 text-right text-xs text-muted tabular-nums sm:block">{((h.valueUsd / total) * 100).toFixed(1)}%</span>
              <button
                onClick={() => toggle(toWatchToken(h))}
                aria-label={has(h.mint) ? `Remove ${h.symbol} from watchlist` : `Add ${h.symbol} to watchlist`}
                aria-pressed={has(h.mint)}
                className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors ${has(h.mint) ? "text-amber-300" : "text-muted hover:bg-border hover:text-fg"}`}
              >
                <Star className={`size-4 ${has(h.mint) ? "fill-current" : ""}`} />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {rows.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted">No tokens match “{query}”</li>}
      </ul>
    </section>
  );
}

function TokenIcon({ holding }: { holding: Holding }) {
  if (holding.logo) {
    return <Image src={holding.logo} alt="" width={36} height={36} className="size-9 rounded-full bg-border" unoptimized />;
  }
  return (
    <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-[#9945ff] to-[#14f195] text-xs font-semibold text-black">
      {holding.symbol.slice(0, 1)}
    </span>
  );
}

function ConnectHero() {
  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-4xl flex-col items-center py-16 text-center md:py-24">
      <span className="mb-6 grid size-14 place-items-center rounded-2xl border border-border bg-surface">
        <Sparkles className="size-6 text-accent" />
      </span>
      <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">
        Every token you hold.
        <br />
        <span className="bg-gradient-to-r from-[#a45cff] via-[#5f8bff] to-[#14f195] bg-clip-text text-transparent">Every token worth finding.</span>
      </h1>
      <p className="mt-5 max-w-md text-balance text-muted">
        Connect a wallet to track your Solana portfolio, from SOL to tokenized stocks, and discover what’s moving beyond the top 100. Priced live by CoinGecko.
      </p>
      <div className="mt-8"><WalletButton /></div>
      <p className="mt-4 text-xs text-muted">Read-only. We never request signatures or transactions.</p>
    </motion.section>
  );
}

function PortfolioSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <div className="grid gap-4 md:grid-cols-[1fr_320px]">
        <div className="h-52 animate-pulse rounded-3xl bg-surface" />
        <div className="h-52 animate-pulse rounded-3xl bg-surface" />
      </div>
      <div className="space-y-px overflow-hidden rounded-3xl bg-surface">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-[68px] animate-pulse border-b border-border bg-surface" style={{ animationDelay: `${i * 80}ms` }} />
        ))}
      </div>
    </div>
  );
}

function EmptyWallet() {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-dashed border-border py-16 text-center">
      <p className="text-lg font-medium">Nothing here yet</p>
      <p className="mt-2 px-6 text-sm text-muted">This wallet doesn’t hold any priced tokens. Explore the Radar to find your first long-tail pick.</p>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-border bg-surface py-14 text-center">
      <p className="font-medium">Couldn’t load your portfolio</p>
      <p className="mt-2 text-sm text-muted">{message}</p>
      <button onClick={onRetry} className="mx-auto mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-fg px-4 text-sm font-medium text-bg">
        <RefreshCw className="size-4" /> Try again
      </button>
    </div>
  );
}

/** Minimal snapshot for the watchlist; live data (volume, liquidity, age…) fills in on refresh. */
function toWatchToken(h: Holding): RadarToken {
  return {
    mint: h.mint,
    symbol: h.symbol,
    name: h.name,
    logo: h.logo,
    priceUsd: h.priceUsd,
    change24h: h.change24h,
    volume24h: 0,
    liquidityUsd: 0,
    marketCapUsd: null,
    createdAt: null,
    poolAddress: null,
  };
}
