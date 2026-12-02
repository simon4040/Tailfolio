import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CoinGeckoError, getTokenDetail } from "@/lib/coingecko";
import { TokenDetailView } from "@/components/token/token-detail-view";

type Props = { params: Promise<{ id: string }> };

// Shared between generateMetadata and the page so CoinGecko is queried once per request.
const loadToken = cache((id: string) => getTokenDetail(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const token = await loadToken(id);
    return { title: `${token.name} (${token.symbol.toUpperCase()}) | Tailfolio` };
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
