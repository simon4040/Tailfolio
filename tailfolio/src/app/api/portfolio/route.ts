import { NextResponse, type NextRequest } from "next/server";
import { CoinGeckoError } from "@/lib/coingecko";
import { ADDRESS_RE, getPortfolio } from "@/lib/portfolio";

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address") ?? "";
  if (!ADDRESS_RE.test(address)) {
    return NextResponse.json({ error: "Invalid wallet address" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getPortfolio(address));
  } catch (e) {
    if (e instanceof CoinGeckoError && e.status === 429) {
      return NextResponse.json({ error: "Rate limit reached. Retrying shortly." }, { status: 429 });
    }
    return NextResponse.json({ error: "Could not load portfolio" }, { status: 502 });
  }
}
