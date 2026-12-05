"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, HeartPulse, ShieldAlert, ShieldCheck, ShieldQuestion, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { formatPct, formatUsd } from "@/lib/format";
import { analyze, buildBrief, overallStatus, SEGMENT_COLOR, SEGMENT_LABEL, SEGMENT_SHORT, tallyRisk, type OverallStatus } from "@/lib/portfolio-health";
import type { RiskLevel, RiskReport } from "@/lib/risk";
import type { Holding } from "@/lib/types";
import { useApiMany } from "@/lib/use-api";
import { useAssistant } from "@/components/assistant/assistant-provider";

const STATUS_STYLE: Record<OverallStatus["level"], string> = {
  good: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  watch: "border-amber-300/30 bg-amber-300/10 text-amber-300",
  high: "border-rose-400/30 bg-rose-400/10 text-rose-300",
};

export const RISK_UI: Record<RiskLevel, { label: string; cls: string; Icon: typeof ShieldCheck }> = {
  low: { label: "Lower risk", cls: "bg-emerald-400/10 text-emerald-300", Icon: ShieldCheck },
  medium: { label: "Medium risk", cls: "bg-amber-300/10 text-amber-300", Icon: ShieldAlert },
  high: { label: "High risk", cls: "bg-rose-400/10 text-rose-300", Icon: ShieldAlert },
  unknown: { label: "Not enough data", cls: "bg-border text-muted", Icon: ShieldQuestion },
};

// Collapsed by default so the card never pushes the holdings list down. The choice is remembered.
const OPEN_KEY = "tailfolio:health:open";
const openListeners = new Set<() => void>();
function readOpen() {
  try {
    return localStorage.getItem(OPEN_KEY) === "1";
  } catch {
    return false;
  }
}
function subscribeOpen(cb: () => void) {
  openListeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === OPEN_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    openListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function writeOpen(v: boolean) {
  try {
    localStorage.setItem(OPEN_KEY, v ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
  openListeners.forEach((f) => f());
}

interface Props {
  holdings: Holding[];
  totalUsd: number;
  change24hPct: number;
  change24hUsd: number;
  stockMints: Set<string>;
}

export function HealthCard({ holdings, totalUsd, change24hPct, change24hUsd, stockMints }: Props) {
  const { setOpen, send } = useAssistant();
  const expanded = useSyncExternalStore(subscribeOpen, readOpen, () => false);
  const a = useMemo(() => analyze(holdings, totalUsd, stockMints), [holdings, totalUsd, stockMints]);

  const urls = a.riskCandidates.map((h) => `/api/risk?mint=${h.mint}`);
  const risk = useApiMany<{ report: RiskReport }>(urls);
  const entries = a.riskCandidates.map((holding, i) => ({ holding, level: risk.get(urls[i] as string)?.report.level ?? null }));
  const tally = risk.pending === 0 && entries.length > 0 ? tallyRisk(entries, a.total) : null;

  const status = overallStatus(a, tally);
  const brief = buildBrief(a, change24hPct, change24hUsd, tally);

  const explain = () => {
    setOpen(true);
    void send("Explain my portfolio health in plain language and what I should keep an eye on.");
  };

  const topLine = a.top ? `${a.top.pct.toFixed(0)}% in ${a.top.symbol}` : "No holdings";
  const riskLine = a.riskCandidates.length === 0 ? "nothing to risk-check" : tally ? (tally.flagged.length > 0 ? `${tally.flagged.length} of ${tally.checked} flagged` : "no risk flags") : "checking risk";

  return (
    <section className="rounded-3xl border border-border bg-surface/80 backdrop-blur" aria-label="Portfolio health">
      <button
        type="button"
        onClick={() => writeOpen(!expanded)}
        aria-expanded={expanded}
        aria-controls="portfolio-health-body"
        className="flex min-h-16 w-full items-center gap-3 rounded-3xl p-4 text-left transition hover:bg-border/30 active:scale-[0.995] sm:px-6"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#9945ff]/30 to-[#14f195]/30">
          <HeartPulse className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-base font-semibold tracking-tight">Portfolio health</span>
            <span className={`inline-flex h-6 items-center rounded-full border px-2.5 text-xs font-semibold ${STATUS_STYLE[status.level]}`}>{status.label}</span>
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted">
            {expanded ? "Your daily snapshot" : `${topLine} · ${riskLine}`}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted">
          <span className="hidden sm:inline">{expanded ? "Hide" : "Show details"}</span>
          <ChevronDown className={`size-5 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id="portfolio-health-body"
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-5 sm:px-6 sm:pb-6">
              <div className="space-y-1.5 border-t border-border pt-4 text-[15px] leading-relaxed text-pretty">
                {brief.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <Tile title="What you hold">
          <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Portfolio mix">
            {a.mix.map((m) => (
              <div key={m.segment} style={{ width: `${Math.max(m.pct, 1.5)}%`, background: SEGMENT_COLOR[m.segment] }} />
            ))}
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            {a.mix.map((m) => (
              <li key={m.segment} className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: SEGMENT_COLOR[m.segment] }} />
                  <span className="truncate" title={SEGMENT_LABEL[m.segment]}>
                    {SEGMENT_SHORT[m.segment]}
                  </span>
                </span>
                <span className="tabular-nums text-muted">
                  {m.pct.toFixed(0)}% · {formatUsd(m.usd)}
                </span>
              </li>
            ))}
          </ul>
        </Tile>

        <Tile title="Concentration">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums">{a.top ? `${a.top.pct.toFixed(0)}%` : "N/A"}</span>
            <span className="text-sm text-muted">in {a.top?.symbol ?? "your top token"}</span>
          </div>
          <p className="mt-1 text-sm">
            <span className={a.concentration.level === "high" ? "text-rose-300" : a.concentration.level === "watch" ? "text-amber-300" : "text-emerald-300"}>{a.concentration.label}</span>
            <span className="text-muted"> · top 3 hold {a.top3Pct.toFixed(0)}%</span>
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">Putting most of your money in one token means one bad day can hit your whole portfolio.</p>
        </Tile>

        <Tile title="Today's movers">
          {a.best || a.worst ? (
            <ul className="space-y-2 text-sm">
              {a.best && <MoverRow kind="up" symbol={a.best.symbol} mint={a.best.mint} pct={a.best.pct} usd={a.best.usd} />}
              {a.worst && <MoverRow kind="down" symbol={a.worst.symbol} mint={a.worst.mint} pct={a.worst.pct} usd={a.worst.usd} />}
            </ul>
          ) : (
            <p className="text-sm text-muted">No meaningful 24h moves among your larger holdings.</p>
          )}
        </Tile>

        <Tile title="Risk check on your other tokens">
          {a.riskCandidates.length === 0 ? (
            <p className="text-sm text-muted">You hold only core assets, stablecoins and real-world assets (or very small amounts), so there is nothing to check here.</p>
          ) : (
            <ul className="space-y-1.5">
              {a.riskCandidates.map((h, i) => {
                const level = risk.get(urls[i] as string)?.report.level;
                const ui = level ? RISK_UI[level] : null;
                return (
                  <li key={h.mint}>
                    <Link href={`/token/${h.mint}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 text-sm transition hover:bg-border/60 active:scale-[0.99]">
                      <span className="min-w-0 truncate">
                        <span className="font-medium">{h.symbol}</span>
                        <span className="text-muted"> · {a.total > 0 ? ((h.valueUsd / a.total) * 100).toFixed(1) : "0"}%</span>
                      </span>
                      {ui ? (
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${ui.cls}`}>
                          <ui.Icon className="size-3.5" />
                          {ui.label}
                        </span>
                      ) : (
                        <span className="h-6 w-24 animate-pulse rounded-full bg-border/70" aria-label="Checking" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Tile>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted sm:max-w-md">
          Built from your live holdings and CoinGecko data. Core means SOL, staked SOL, BTC and ETH. This is information, not financial advice, and a lower risk read is not a safe one.
        </p>
        <button
          onClick={explain}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-medium transition hover:bg-border active:scale-95"
        >
          <Sparkles className="size-4 text-accent" />
          Ask AI to explain
          <ArrowRight className="size-4" />
        </button>
      </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Tile({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-bg/40 p-4">
      <h3 className="mb-3 text-[11px] font-medium uppercase tracking-wider text-muted">{title}</h3>
      {children}
    </div>
  );
}

function MoverRow({ kind, symbol, mint, pct, usd }: { kind: "up" | "down"; symbol: string; mint: string; pct: number; usd: number }) {
  const up = kind === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <li>
      <Link href={`/token/${mint}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 transition hover:bg-border/60 active:scale-[0.99]">
        <span className="flex min-w-0 items-center gap-2">
          <Icon className={`size-4 shrink-0 ${up ? "text-emerald-400" : "text-rose-400"}`} />
          <span className="min-w-0 truncate">
            <span className="font-medium">{symbol}</span>
            <span className="text-muted"> · {up ? "best" : "weakest"}</span>
          </span>
        </span>
        <span className={`shrink-0 text-right tabular-nums ${up ? "text-emerald-400" : "text-rose-400"}`}>
          {formatPct(pct)}
          <span className="block text-xs text-muted">
            {usd >= 0 ? "+" : "-"}
            {formatUsd(Math.abs(usd))}
          </span>
        </span>
      </Link>
    </li>
  );
}
