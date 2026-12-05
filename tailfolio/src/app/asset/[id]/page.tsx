import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoinGeckoError, getRwaAsset, getRwaTokenRows } from "@/lib/coingecko";
import { AssetView } from "@/components/asset/asset-view";

const load = cache((id: string) => getRwaAsset(id));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  try {
    const a = await load(id);
    const name = a.name.replace(/\s*\(pre-ipo\)\s*/i, "");
    return {
      title: `${name} tokens by issuer | Tailfolio`,
      description: `Compare every ${name} token on Solana across issuers: price, liquidity, volume and a plain-language risk check.`,
    };
  } catch {
    return { title: "Tokenized asset | Tailfolio" };
  }
}

export default async function AssetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let asset;
  try {
    asset = await load(id);
  } catch (e) {
    if (e instanceof CoinGeckoError && (e.status === 404 || e.status === 400)) notFound();
    throw e;
  }
  const rows = await getRwaTokenRows(asset);
  return <AssetView asset={asset} rows={rows} />;
}
