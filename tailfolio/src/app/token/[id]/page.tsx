import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CoinGeckoError, getTokenDetail } from "@/lib/coingecko";
import { formatTokenPrice } from "@/lib/format";
import { TokenDetailView } from "@/components/token/token-detail-view";

type Props = { params: Promise<{ id: string }> };

// Shared between generateMetadata and the page so CoinGecko is queried once per request.
const loadToken = cache((id: string) => getTokenDetail(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const token = await loadToken(id);
    const symbol = token.symbol.toUpperCase();
    const title = `${token.name} (${symbol}) | Tailfolio`;
    const change = token.change24h == null ? "" : `, ${token.change24h >= 0 ? "+" : ""}${token.change24h.toFixed(2)}% in 24h`;
    const description = `${token.name} is at ${formatTokenPrice(token.priceUsd)}${change}. Live chart, trades and a plain-language risk check on Tailfolio.`;
    return { title, description, openGraph: { title, description, type: "website" }, twitter: { card: "summary_large_image", title, description } };
  } catch {
    return { title: "Token | Tailfolio" };
  }
}

export default async function TokenPage({ params }: Props) {
  const { id } = await params;
  try {
    return <TokenDetailView token={await loadToken(id)} />;
  } catch (e) {
    if (e instanceof CoinGeckoError && e.status === 404) notFound();
    throw e;
  }
}
