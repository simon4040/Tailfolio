import { NextResponse, type NextRequest } from "next/server";
import { ADDRESS_RE } from "@/lib/portfolio";
import { getPortfolioHistory, isRange } from "@/lib/portfolio-history";

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address") ?? "";
  const days = Number(req.nextUrl.searchParams.get("days") ?? 7);
  if (!ADDRESS_RE.test(address) || !isRange(days)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getPortfolioHistory(address, days));
  } catch {
    return NextResponse.json({ error: "History unavailable" }, { status: 502 });
  }
}
