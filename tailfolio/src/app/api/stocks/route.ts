import { NextResponse } from "next/server";
import { getTokenizedStocks } from "@/lib/coingecko";
import { upstreamError } from "@/lib/terminal-api";

export async function GET() {
  try {
    return NextResponse.json({ stocks: await getTokenizedStocks() });
  } catch (e) {
    return upstreamError(e);
  }
}
