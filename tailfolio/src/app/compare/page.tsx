import type { Metadata } from "next";
import { CompareView } from "@/components/compare/compare-view";

export const metadata: Metadata = {
  title: "Compare tokens | Tailfolio",
  description: "Compare up to four Solana tokens or tokenized stocks side by side: performance, liquidity, volume and risk.",
};

const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export default async function ComparePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = typeof sp.tokens === "string" ? sp.tokens : "";
  const mints = [...new Set(raw.split(",").filter((m) => MINT_RE.test(m)))].slice(0, 4);
  return <CompareView initialMints={mints} />;
}
