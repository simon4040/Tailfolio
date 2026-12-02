import "server-only";
import { NextResponse } from "next/server";
import { CoinGeckoError } from "@/lib/coingecko";

/** Solana base58 address (mint or pool). */
export const ADDR_RE = /^[1-9A-HJ-NP-Za-km-z]{32,64}$/;

export const badRequest = (message: string) => NextResponse.json({ error: message }, { status: 400 });

export function upstreamError(e: unknown) {
  if (e instanceof CoinGeckoError) {
    if (e.status === 404) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (e.status === 429) return NextResponse.json({ error: "Rate limit reached. Retrying shortly." }, { status: 429 });
  }
  return NextResponse.json({ error: "Could not load market data" }, { status: 502 });
}
