import type { Holding } from "./types";
import type { RiskLevel } from "./risk";
import { formatPct, formatUsd } from "./format";

/**
 * Pure, deterministic portfolio analysis. Everything shown on the health card and written in the
 * daily brief comes from the holdings the app already loaded, so nothing here can be invented.
 * Stablecoins and core assets are matched by mint address, never by ticker, so a look-alike
 * token named "USDC" is not treated as a stablecoin.
 */

export type Segment = "core" | "stable" | "stock" | "other";

export const SEGMENT_LABEL: Record<Segment, string> = {
  core: "Core (SOL, staked SOL, BTC, ETH)",
  stable: "Stablecoins",
  stock: "Real-world assets (stocks, ETFs, pre-IPO)",
  other: "Other tokens",
};

export const SEGMENT_SHORT: Record<Segment, string> = {
  core: "Core assets",
  stable: "Stablecoins",
  stock: "Real-world assets",
  other: "Other tokens",
};

export const SEGMENT_COLOR: Record<Segment, string> = {
  core: "#9945ff",
  stable: "#38bdf8",
  stock: "#14f195",
  other: "#fbbf24",
};

const STABLE_MINTS = new Set([
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenEwNYB", // USDT
  "2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo", // PYUSD
]);

const CORE_MINTS = new Set([
  "So11111111111111111111111111111111111111112", // SOL
  "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So", // mSOL
  "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn", // JitoSOL
  "bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1", // bSOL
  "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs", // ETH (Wormhole)
  "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh", // WBTC (Wormhole)
  "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij", // cbBTC
]);

export function classify(h: Holding, stockMints: Set<string>): Segment {
  if (STABLE_MINTS.has(h.mint)) return "stable";
  if (CORE_MINTS.has(h.mint)) return "core";
  if (stockMints.has(h.mint)) return "stock";
  return "other";
}

export interface Mover {
  symbol: string;
  mint: string;
  pct: number;
  usd: number;
}

export interface HealthAnalysis {
  total: number;
  mix: { segment: Segment; usd: number; pct: number }[];
  top: { symbol: string; pct: number; segment: Segment } | null;
  top3Pct: number;
  concentration: { level: "good" | "watch" | "high"; label: string };
  best: Mover | null;
  worst: Mover | null;
  /** Largest "other" holdings, the ones worth a risk check */
  riskCandidates: Holding[];
}

export function analyze(holdings: Holding[], total: number, stockMints: Set<string>): HealthAnalysis {
  const sorted = [...holdings].sort((a, b) => b.valueUsd - a.valueUsd);
  const safeTotal = total > 0 ? total : sorted.reduce((s, h) => s + h.valueUsd, 0);
  const pctOf = (v: number) => (safeTotal > 0 ? (v / safeTotal) * 100 : 0);

  const buckets: Record<Segment, number> = { core: 0, stable: 0, stock: 0, other: 0 };
  for (const h of sorted) buckets[classify(h, stockMints)] += h.valueUsd;
  const mix = (Object.keys(buckets) as Segment[])
    .map((segment) => ({ segment, usd: buckets[segment], pct: pctOf(buckets[segment]) }))
    .filter((m) => m.usd > 0)
    .sort((a, b) => b.usd - a.usd);

  const first = sorted[0];
  const top = first ? { symbol: first.symbol, pct: pctOf(first.valueUsd), segment: classify(first, stockMints) } : null;
  const top3Pct = pctOf(sorted.slice(0, 3).reduce((s, h) => s + h.valueUsd, 0));

  let concentration: HealthAnalysis["concentration"] = { level: "good", label: "Well spread" };
  if (sorted.length <= 1) concentration = { level: "watch", label: "Single asset" };
  else if (top && top.segment === "stable") concentration = { level: "good", label: "Mostly stablecoins" };
  else if (top && top.pct >= 75) concentration = { level: "high", label: "Very concentrated" };
  else if (top && top.pct >= 50) concentration = { level: "watch", label: "Concentrated" };
  else if (top && top.pct >= 30) concentration = { level: "good", label: "Moderately spread" };

  // Ignore dust so a $0.40 token that moved 300% does not become the headline.
  const floor = Math.max(1, safeTotal * 0.005);
  const movers: Mover[] = sorted
    .filter((h) => h.valueUsd >= floor && h.change24h != null && classify(h, stockMints) !== "stable")
    .map((h) => {
      const pct = h.change24h as number;
      return { symbol: h.symbol, mint: h.mint, pct, usd: h.valueUsd - h.valueUsd / (1 + pct / 100) };
    });
  const byPct = [...movers].sort((a, b) => b.pct - a.pct);
  const best = byPct[0] && byPct[0].pct > 0 ? byPct[0] : null;
  const last = byPct[byPct.length - 1];
  const worst = last && last.pct < 0 && last.mint !== best?.mint ? last : null;

  const riskCandidates = sorted.filter((h) => classify(h, stockMints) === "other" && h.valueUsd >= 5).slice(0, 4);

  return { total: safeTotal, mix, top, top3Pct, concentration, best, worst, riskCandidates };
}

export interface RiskTally {
  checked: number;
  flagged: { symbol: string; level: RiskLevel }[];
  /** Share of the portfolio held in tokens flagged medium or high */
  flaggedPct: number;
  anyHigh: boolean;
}

export function tallyRisk(entries: { holding: Holding; level: RiskLevel | null }[], total: number): RiskTally {
  const known = entries.filter((e): e is { holding: Holding; level: RiskLevel } => e.level != null && e.level !== "unknown");
  const flagged = known.filter((e) => e.level === "medium" || e.level === "high");
  const flaggedUsd = flagged.reduce((s, e) => s + e.holding.valueUsd, 0);
  return {
    checked: known.length,
    flagged: flagged.map((e) => ({ symbol: e.holding.symbol, level: e.level })),
    flaggedPct: total > 0 ? (flaggedUsd / total) * 100 : 0,
    anyHigh: flagged.some((e) => e.level === "high"),
  };
}

export type OverallStatus = { level: "good" | "watch" | "high"; label: string };

export function overallStatus(a: HealthAnalysis, risk: RiskTally | null): OverallStatus {
  let points = a.concentration.level === "high" ? 2 : a.concentration.level === "watch" ? 1 : 0;
  if (risk) {
    if (risk.anyHigh) points += 3;
    else if (risk.flagged.length > 0) points += 1;
    if (risk.flaggedPct >= 25) points += 1;
  }
  if (points >= 3) return { level: "high", label: "Needs attention" };
  if (points >= 1) return { level: "watch", label: "Worth a look" };
  return { level: "good", label: "Looks healthy" };
}

const signed = (n: number) => `${n >= 0 ? "+" : "-"}${formatUsd(Math.abs(n))}`;

/** Short, factual brief. Every sentence is built from computed numbers. */
export function buildBrief(a: HealthAnalysis, change24hPct: number, change24hUsd: number, risk: RiskTally | null): string[] {
  const out: string[] = [];
  const dir = change24hPct >= 0 ? "up" : "down";
  out.push(`Your portfolio is worth ${formatUsd(a.total)}, ${dir} ${formatPct(Math.abs(change24hPct)).replace("+", "")} (${signed(change24hUsd)}) in the last 24 hours.`);

  if (a.best && a.worst) out.push(`${a.best.symbol} is your best performer today (${formatPct(a.best.pct)}) and ${a.worst.symbol} the weakest (${formatPct(a.worst.pct)}).`);
  else if (a.best) out.push(`${a.best.symbol} is your best performer today (${formatPct(a.best.pct)}).`);
  else if (a.worst) out.push(`${a.worst.symbol} is your weakest holding today (${formatPct(a.worst.pct)}).`);

  if (a.top) out.push(`Your largest position, ${a.top.symbol}, is ${a.top.pct.toFixed(0)}% of the portfolio (${a.concentration.label.toLowerCase()}).`);

  if (risk && risk.checked > 0) {
    if (risk.flagged.length > 0) {
      const names = risk.flagged.map((f) => f.symbol).join(", ");
      out.push(`${risk.flagged.length} of your ${risk.checked} largest other tokens carry a medium or high risk flag (${names}).`);
    } else {
      out.push(`None of your ${risk.checked} largest other tokens show a medium or high risk flag. That is not a guarantee of safety.`);
    }
  }
  return out;
}
