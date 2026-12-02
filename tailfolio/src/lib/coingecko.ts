import "server-only";
import type { Feed, RadarToken } from "@/lib/types";

const BASE = process.env.COINGECKO_API_BASE ?? "https://pro-api.coingecko.com/api/v3";
const HEADER = process.env.COINGECKO_API_HEADER ?? "x-cg-pro-api-key";
const KEY = process.env.COINGECKO_API_KEY;

export class CoinGeckoError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function cg<T>(path: string, revalidate = 30): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: "application/json", ...(KEY ? { [HEADER]: KEY } : {}) },
    next: { revalidate },
  });
  if (!res.ok) {
    throw new CoinGeckoError(
      res.status === 429 ? "CoinGecko rate limit reached" : `CoinGecko error ${res.status}`,
      res.status,
    );
  }
  return (await res.json()) as T;
}

const chunk = <T,>(arr: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(arr.length / size) }, (_, i) => arr.slice(i * size, i * size + size));

export interface PriceInfo {
  priceUsd: number;
  change24h: number | null;
}

/** SOL spot price + 24h change. */
export async function getSolPrice(): Promise<PriceInfo> {
  const data = await cg<{ solana: { usd: number; usd_24h_change?: number } }>(
    "/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true",
  );
  return { priceUsd: data.solana.usd, change24h: data.solana.usd_24h_change ?? null };
}

interface OnchainPriceResponse {
  data: {
    attributes: {
      token_prices: Record<string, string | null>;
      h24_price_change_percentage?: Record<string, string | null>;
    };
  };
}

/** Prices for any Solana SPL / Token-2022 mints via CoinGecko on-chain data (30 per call). */
export async function getTokenPrices(mints: string[]): Promise<Map<string, PriceInfo>> {
  const out = new Map<string, PriceInfo>();
  const results = await Promise.all(
    chunk(mints, 30).map((group) =>
      cg<OnchainPriceResponse>(
        `/onchain/simple/networks/solana/token_price/${group.join(",")}?include_24hr_price_change=true`,
      ),
    ),
  );
  for (const r of results) {
    const { token_prices, h24_price_change_percentage } = r.data.attributes;
    for (const [mint, price] of Object.entries(token_prices)) {
      if (price == null) continue;
      const change = h24_price_change_percentage?.[mint];
      out.set(mint, { priceUsd: Number(price), change24h: change != null ? Number(change) : null });
    }
  }
  return out;
}

export interface TokenMeta {
  symbol: string;
  name: string;
  logo: string | null;
}

interface OnchainMetaResponse {
  data: { attributes: { address: string; name: string; symbol: string; image_url?: string | null } }[];
}

export async function getTokenMeta(mints: string[]): Promise<Map<string, TokenMeta>> {
  const out = new Map<string, TokenMeta>();
  if (mints.length === 0) return out;
  const results = await Promise.all(
    chunk(mints, 30).map((group) =>
      cg<OnchainMetaResponse>(`/onchain/networks/solana/tokens/multi/${group.join(",")}`, 3600),
    ),
  );
  for (const r of results) {
    for (const { attributes: a } of r.data) {
      out.set(a.address, {
        symbol: a.symbol,
        name: a.name,
        logo: a.image_url && a.image_url !== "missing.png" ? a.image_url : null,
      });
    }
  }
  return out;
}

/* ---------------------------------------------------------------------------
 * Long Tail Radar
 * ------------------------------------------------------------------------- */

const WSOL = "So11111111111111111111111111111111111111112";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const USDT = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
/** Majors and stables are not "long tail", so they are excluded from discovery feeds. */
const EXCLUDED = new Set([WSOL, USDC, USDT]);

const num = (v: string | null | undefined): number | null => {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

interface PoolAttributes {
  address: string;
  pool_created_at?: string | null;
  base_token_price_usd?: string | null;
  fdv_usd?: string | null;
  market_cap_usd?: string | null;
  reserve_in_usd?: string | null;
  price_change_percentage?: Record<string, string | null>;
  volume_usd?: Record<string, string | null>;
}

interface PoolResource {
  id: string;
  attributes: PoolAttributes;
  relationships?: { base_token?: { data?: { id: string } } };
}

interface IncludedToken {
  id: string;
  type: string;
  attributes: { address: string; name: string; symbol: string; image_url?: string | null };
}

interface PoolsResponse {
  data: PoolResource[];
  included?: IncludedToken[];
}

const image = (url?: string | null) => (url && url !== "missing.png" ? url : null);

function poolToToken(pool: PoolResource, tokens: Map<string, IncludedToken>, keepMajors = false): RadarToken | null {
  const a = pool.attributes;
  const baseId = pool.relationships?.base_token?.data?.id;
  const token = baseId ? tokens.get(baseId) : undefined;
  const price = num(a.base_token_price_usd);
  if (!token || price == null || price <= 0 || (!keepMajors && EXCLUDED.has(token.attributes.address))) return null;

  return {
    mint: token.attributes.address,
    symbol: token.attributes.symbol,
    name: token.attributes.name,
    logo: image(token.attributes.image_url),
    priceUsd: price,
    change24h: num(a.price_change_percentage?.h24),
    volume24h: num(a.volume_usd?.h24) ?? 0,
    liquidityUsd: num(a.reserve_in_usd) ?? 0,
    marketCapUsd: num(a.market_cap_usd) ?? num(a.fdv_usd),
    createdAt: a.pool_created_at ?? null,
    poolAddress: a.address,
  };
}

const FEED_PATH: Record<Feed, (page: number) => string> = {
  trending: (p) => `/onchain/networks/solana/trending_pools?include=base_token&duration=24h&page=${p}`,
  new: (p) => `/onchain/networks/solana/new_pools?include=base_token&page=${p}`,
  volume: (p) => `/onchain/networks/solana/pools?include=base_token&sort=h24_volume_usd_desc&page=${p}`,
};

/** Fetches 3 pages (~60 pools) of a feed, de-duplicated by token, preserving CoinGecko's ranking. */
export async function getRadarTokens(feed: Feed): Promise<RadarToken[]> {
  const settled = await Promise.allSettled([1, 2, 3].map((p) => cg<PoolsResponse>(FEED_PATH[feed](p), 60)));
  const pages = settled.flatMap((s) => (s.status === "fulfilled" ? [s.value] : []));
  if (pages.length === 0) {
    const failure = settled.find((s): s is PromiseRejectedResult => s.status === "rejected");
    throw failure?.reason ?? new Error("No data");
  }

  const included = new Map<string, IncludedToken>();
  for (const page of pages) for (const t of page.included ?? []) included.set(t.id, t);

  const seen = new Set<string>();
  const out: RadarToken[] = [];
  for (const page of pages) {
    for (const pool of page.data) {
      const token = poolToToken(pool, included);
      if (!token || seen.has(token.mint)) continue;
      seen.add(token.mint);
      out.push(token);
    }
  }
  return out;
}

interface TokensMultiResponse {
  data: {
    attributes: {
      address: string;
      name: string;
      symbol: string;
      image_url?: string | null;
      price_usd?: string | null;
      fdv_usd?: string | null;
      market_cap_usd?: string | null;
      total_reserve_in_usd?: string | null;
      volume_usd?: Record<string, string | null>;
    };
    relationships?: { top_pools?: { data?: { id: string }[] } };
  }[];
  included?: { id: string; type: string; attributes: PoolAttributes }[];
}

/** Live data for specific mints (used by the Watchlist). */
export async function getTokensByMints(mints: string[]): Promise<RadarToken[]> {
  const pages = await Promise.all(
    chunk(mints, 30).map((group) =>
      cg<TokensMultiResponse>(`/onchain/networks/solana/tokens/multi/${group.join(",")}?include=top_pools`, 30),
    ),
  );

  const out: RadarToken[] = [];
  for (const page of pages) {
    const pools = new Map((page.included ?? []).filter((i) => i.type === "pool").map((p) => [p.id, p.attributes]));
    for (const { attributes: a, relationships } of page.data) {
      const price = num(a.price_usd);
      if (price == null) continue;
      const poolId = relationships?.top_pools?.data?.[0]?.id;
      const pool = poolId ? pools.get(poolId) : undefined;
      out.push({
        mint: a.address,
        symbol: a.symbol,
        name: a.name,
        logo: image(a.image_url),
        priceUsd: price,
        change24h: num(pool?.price_change_percentage?.h24),
        volume24h: num(a.volume_usd?.h24) ?? 0,
        liquidityUsd: num(a.total_reserve_in_usd) ?? 0,
        marketCapUsd: num(a.market_cap_usd) ?? num(a.fdv_usd),
        createdAt: pool?.pool_created_at ?? null,
        poolAddress: pool?.address ?? null,
      });
    }
  }
  return out;
}

/** Search Solana tokens by name, symbol or mint (most liquid pool per token first). */
export async function searchTokens(query: string, limit = 5): Promise<RadarToken[]> {
  const res = await cg<PoolsResponse>(
    `/onchain/search/pools?query=${encodeURIComponent(query)}&network=solana&include=base_token`,
    60,
  );
  const included = new Map((res.included ?? []).map((t) => [t.id, t]));
  const tokens = res.data
    .map((pool) => poolToToken(pool, included, true))
    .filter((t): t is RadarToken => t !== null)
    .sort((a, b) => b.liquidityUsd - a.liquidityUsd);
  const seen = new Set<string>();
  return tokens.filter((t) => (seen.has(t.mint) ? false : (seen.add(t.mint), true))).slice(0, limit);
}

export interface MarketCoin {
  id: string;
  symbol: string;
  name: string;
  priceUsd: number | null;
  marketCapUsd: number | null;
  volume24hUsd: number | null;
  change24h: number | null;
  change7d: number | null;
  change30d: number | null;
}

interface MarketsRow {
  id: string;
  symbol: string;
  name: string;
  current_price: number | null;
  market_cap: number | null;
  total_volume: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
}

/** Established coins by CoinGecko id (e.g. "solana", "bitcoin", "bonk"). */
export async function getMarketCoins(ids: string[]): Promise<MarketCoin[]> {
  const rows = await cg<MarketsRow[]>(
    `/coins/markets?vs_currency=usd&ids=${ids.map(encodeURIComponent).join(",")}&price_change_percentage=24h,7d,30d`,
    60,
  );
  return rows.map((r) => ({
    id: r.id,
    symbol: r.symbol,
    name: r.name,
    priceUsd: r.current_price,
    marketCapUsd: r.market_cap,
    volume24hUsd: r.total_volume,
    change24h: r.price_change_percentage_24h_in_currency ?? null,
    change7d: r.price_change_percentage_7d_in_currency ?? null,
    change30d: r.price_change_percentage_30d_in_currency ?? null,
  }));
}

/* ---------------------------------------------------------------------------
 * Historical prices (portfolio performance chart)
 * ------------------------------------------------------------------------- */

interface OhlcvResponse {
  data: { attributes: { ohlcv_list: number[][] } };
}

/** Close prices from a pool's OHLCV candles, keyed by candle start (unix ms), priced in `mint`. */
export async function getPoolCloses(
  pool: string,
  mint: string,
  timeframe: "day" | "hour",
  aggregate: number,
  limit: number,
): Promise<[number, number][]> {
  const res = await cg<OhlcvResponse>(
    `/onchain/networks/solana/pools/${pool}/ohlcv/${timeframe}?aggregate=${aggregate}&limit=${limit}&currency=usd&token=${mint}`,
    900,
  );
  return res.data.attributes.ohlcv_list.flatMap((row) => {
    const ts = row[0];
    const close = row[4];
    return ts == null || close == null ? [] : [[ts * 1000, close] as [number, number]];
  });
}

/** [unix ms, usd price] pairs for an established coin. */
export async function getCoinPrices(id: string, days: number, daily = false): Promise<[number, number][]> {
  const res = await cg<{ prices: [number, number][] }>(
    `/coins/${id}/market_chart?vs_currency=usd&days=${days}${daily ? "&interval=daily" : ""}`,
    900,
  );
  return res.prices;
}
