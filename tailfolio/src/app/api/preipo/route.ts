import { NextResponse } from "next/server";
import { CoinGeckoError, getPreIpoAssets } from "@/lib/coingecko";

/** Pre-IPO companies with Solana tokens. Used to label held tokens on the Portfolio page. */
export async function GET() {
  try {
    return NextResponse.json({ assets: await getPreIpoAssets() });
  } catch (e) {
    const limited = e instanceof CoinGeckoError && e.status === 429;
    return NextResponse.json({ error: limited ? "Rate limit reached. Retrying shortly." : "Pre-IPO data is unavailable right now." }, { status: limited ? 429 : 502 });
  }
}
