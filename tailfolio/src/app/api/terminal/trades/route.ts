import { NextResponse, type NextRequest } from "next/server";
import { getPoolTrades } from "@/lib/coingecko";
import { ADDR_RE, badRequest, upstreamError } from "@/lib/terminal-api";

export async function GET(req: NextRequest) {
  const pool = req.nextUrl.searchParams.get("pool") ?? "";
  const mint = req.nextUrl.searchParams.get("mint") ?? "";
  if (!ADDR_RE.test(pool) || !ADDR_RE.test(mint)) return badRequest("Invalid pool or mint");

  try {
    return NextResponse.json({ trades: await getPoolTrades(pool, mint) });
  } catch (e) {
    return upstreamError(e);
  }
}
