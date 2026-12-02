export interface Holding {
  mint: string;
  symbol: string;
  name: string;
  logo: string | null;
  amount: number;
  priceUsd: number;
  valueUsd: number;
  /** 24h price change in percent, null when unknown */
  change24h: number | null;
}

export interface PortfolioResponse {
  address: string;
  totalUsd: number;
  change24hUsd: number;
  change24hPct: number;
  holdings: Holding[];
  updatedAt: number;
}

export const FEEDS = ["trending", "new", "volume"] as const;
export type Feed = (typeof FEEDS)[number];

/** A Solana token as shown on Radar / Watchlist cards (derived from its top pool). */
export interface RadarToken {
  mint: string;
  symbol: string;
  name: string;
  logo: string | null;
  priceUsd: number;
  change24h: number | null;
  volume24h: number;
  liquidityUsd: number;
  /** Market cap, falling back to FDV when CoinGecko has no market cap */
  marketCapUsd: number | null;
  /** ISO timestamp of pool creation, used as token age */
  createdAt: string | null;
  poolAddress: string | null;
}

export interface WatchItem extends RadarToken {
  addedAt: number;
}

export interface HistoryPoint {
  /** Unix ms */
  t: number;
  /** Portfolio value in USD */
  v: number;
}

export interface PortfolioHistory {
  range: 7 | 30;
  points: HistoryPoint[];
  changePct: number;
  /** Share (0-100) of current portfolio value that has real price history */
  coveragePct: number;
}

export interface PriceAlert {
  id: string;
  mint: string;
  symbol: string;
  name: string;
  logo: string | null;
  condition: "above" | "below";
  target: number;
  createdAt: number;
  triggeredAt?: number;
  triggeredPrice?: number;
}
