import { NextResponse, type NextRequest } from "next/server";
import { getPoolOhlcv } from "@/lib/coingecko";
import { ADDR_RE, badRequest, upstreamError } from "@/lib/terminal-api";
import { TIMEFRAMES, type Timeframe } from "@/lib/types";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const pool = sp.get("pool") ?? "";
  const mint = sp.get("mint") ?? "";
  const tf = sp.get("tf") ?? "";
  const beforeRaw = sp.get("before");
  const before = beforeRaw ? Number(beforeRaw) : undefined;

  if (!ADDR_RE.test(pool) || !ADDR_RE.test(mint)) return badRequest("Invalid pool or mint");
  if (!(tf in TIMEFRAMES)) return badRequest("Invalid timeframe");
  if (before !== undefined && (!Number.isFinite(before) || before <= 0)) return badRequest("Invalid cursor");

  try {
    const candles = await getPoolOhlcv(pool, mint, tf as Timeframe, before);
    return NextResponse.json({ candles });
  } catch (e) {
    return upstreamError(e);
  }
}
