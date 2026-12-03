import { NextResponse, type NextRequest } from "next/server";
import { getTokenRiskInput } from "@/lib/coingecko";
import { computeRisk } from "@/lib/risk";
import { ADDR_RE, badRequest, upstreamError } from "@/lib/terminal-api";

export async function GET(req: NextRequest) {
  const mint = req.nextUrl.searchParams.get("mint") ?? "";
  if (!ADDR_RE.test(mint)) return badRequest("Invalid mint");

  try {
    return NextResponse.json({ report: computeRisk(await getTokenRiskInput(mint)) });
  } catch (e) {
    return upstreamError(e);
  }
}
