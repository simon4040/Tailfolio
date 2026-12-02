"use client";

import { prefetchApi } from "./use-api";
import { getTerminalPrefs } from "./use-terminal-prefs";

/**
 * Warms the terminal's data (pools, candles, trades) while a user hovers or touches a token link,
 * so the token page opens with the chart already filled in.
 */
export function prefetchTokenTerminal(token: { mint: string; poolAddress: string | null }) {
  const prefs = getTerminalPrefs();
  const pool = prefs.pools[token.mint] ?? token.poolAddress;
  prefetchApi(`/api/terminal/pools?mint=${token.mint}`);
  if (!pool) return;
  prefetchApi(`/api/terminal/ohlcv?pool=${pool}&mint=${token.mint}&tf=${prefs.tf}`);
  if (prefs.tab === "trades") prefetchApi(`/api/terminal/trades?pool=${pool}&mint=${token.mint}`);
}
