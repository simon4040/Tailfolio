import { NextResponse, type NextRequest } from "next/server";
import { getTokenPools } from "@/lib/coingecko";
import { ADDR_RE, badRequest, upstreamError } from "@/lib/terminal-api";

export async function GET(req: NextRequest) {
  const mint = req.nextUrl.searchParams.get("mint") ?? "";
  if (!ADDR_RE.test(mint)) return badRequest("Invalid mint");

  try {
    return NextResponse.json({ pools: await getTokenPools(mint) });
  } catch (e) {
    return upstreamError(e);
  }
}
