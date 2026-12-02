import "server-only";
import { getCoinPrices, getPoolCloses, getTokensByMints } from "@/lib/coingecko";
import { getPortfolio } from "@/lib/portfolio";
import type { Holding, PortfolioHistory } from "@/lib/types";

const WSOL = "So11111111111111111111111111111111111111112";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const TOP_HOLDINGS = 8;

const RANGES = {
  7: { points: 42, step: 4 * HOUR, timeframe: "hour", aggregate: 4, daily: false },
  30: { points: 30, step: DAY, timeframe: "day", aggregate: 1, daily: true },
} as const;

export function isRange(n: number): n is 7 | 30 {
  return n === 7 || n === 30;
}

/** Snap [ts, price] pairs onto the chart's time buckets (last price in a bucket wins). */
function bucketize(pairs: [number, number][], step: number): Map<number, number> {
  const out = new Map<number, number>();
  for (const [ts, price] of [...pairs].sort((a, b) => a[0] - b[0])) out.set(Math.floor(ts / step) * step, price);
  return out;
}

/** Fill gaps: carry the last known price forward, and the first known price backward. */
function fill(prices: Map<number, number>, axis: number[]): number[] | null {
  const raw = axis.map((t) => prices.get(t));
  const first = raw.find((v): v is number => v !== undefined);
  if (first === undefined) return null;
  let last = first;
  return raw.map((v) => (last = v ?? last));
}

/**
 * Approximates portfolio value over time from CURRENT balances × historical prices
 * (no transaction history needed). The top holdings use real price series; the rest is held flat.
 */
export async function getPortfolioHistory(address: string, range: 7 | 30): Promise<PortfolioHistory> {
  const cfg = RANGES[range];
  const portfolio = await getPortfolio(address);
  if (portfolio.totalUsd <= 0) return { range, points: [], changePct: 0, coveragePct: 0 };

  const end = Math.floor(Date.now() / cfg.step) * cfg.step;
  const axis = Array.from({ length: cfg.points }, (_, i) => end - (cfg.points - 1 - i) * cfg.step);

  const top = portfolio.holdings.slice(0, TOP_HOLDINGS);
  const others = top.filter((h) => h.mint !== WSOL);
  const poolByMint = new Map<string, string | null>();
  if (others.length > 0) {
    try {
      for (const t of await getTokensByMints(others.map((h) => h.mint))) poolByMint.set(t.mint, t.poolAddress);
    } catch {
      /* fall back to flat values for non-SOL tokens */
    }
  }

  const series = await Promise.all(
    top.map(async (h): Promise<{ h: Holding; prices: number[] | null }> => {
      try {
        let pairs: [number, number][] = [];
        if (h.mint === WSOL) {
          pairs = await getCoinPrices("solana", range, cfg.daily);
        } else {
          const pool = poolByMint.get(h.mint);
          if (pool) pairs = await getPoolCloses(pool, h.mint, cfg.timeframe, cfg.aggregate, cfg.points);
        }
        return { h, prices: fill(bucketize(pairs, cfg.step), axis) };
      } catch {
        return { h, prices: null };
      }
    }),
  );

  const covered = series.filter((s) => s.prices);
  const coveredNow = covered.reduce((sum, s) => sum + s.h.valueUsd, 0);
  const flat = portfolio.totalUsd - coveredNow; // everything without history stays constant

  const points = axis.map((t, i) => ({
    t,
    v: flat + covered.reduce((sum, s) => sum + s.h.amount * (s.prices?.[i] ?? 0), 0),
  }));
  // Pin the final point to the live total so the chart ends exactly at the headline number
  const lastPoint = points[points.length - 1];
  if (lastPoint) lastPoint.v = portfolio.totalUsd;

  const first = points[0]?.v ?? 0;
  return {
    range,
    points,
    changePct: first > 0 ? ((portfolio.totalUsd - first) / first) * 100 : 0,
    coveragePct: Math.round((coveredNow / portfolio.totalUsd) * 100),
  };
}
