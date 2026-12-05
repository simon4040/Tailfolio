import { NextResponse, type NextRequest } from "next/server";
import { CoinGeckoError, searchTokens } from "@/lib/coingecko";

/** Global token search for the command palette: symbol, name or Solana mint. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 64) return NextResponse.json({ error: "Type at least 2 characters" }, { status: 400 });
  try {
    return NextResponse.json({ tokens: await searchTokens(q, 8) });
  } catch (e) {
    const limited = e instanceof CoinGeckoError && e.status === 429;
    return NextResponse.json({ error: limited ? "Search is busy. Try again in a moment." : "Search is unavailable right now." }, { status: limited ? 429 : 502 });
  }
}
