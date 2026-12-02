import { NextResponse, type NextRequest } from "next/server";
import { CoinGeckoError, getTokensByMints } from "@/lib/coingecko";

const ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const MAX_MINTS = 60;

export async function GET(req: NextRequest) {
  const mints = (req.nextUrl.searchParams.get("mints") ?? "").split(",").filter(Boolean);
  if (mints.length === 0 || mints.length > MAX_MINTS || !mints.every((m) => ADDRESS_RE.test(m))) {
    return NextResponse.json({ error: "Invalid mints" }, { status: 400 });
  }
  try {
    return NextResponse.json({ tokens: await getTokensByMints(mints) });
  } catch (e) {
    const limited = e instanceof CoinGeckoError && e.status === 429;
    return NextResponse.json(
      { error: limited ? "Rate limit reached. Retrying shortly." : "Could not load tokens" },
      { status: limited ? 429 : 502 },
    );
  }
}
