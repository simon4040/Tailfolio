import { Suspense } from "react";
import type { Metadata } from "next";
import { CoinGeckoError, getRadarTokens } from "@/lib/coingecko";
import { FEEDS, type Feed } from "@/lib/types";
import { RadarHero } from "@/components/radar/radar-hero";
import { FeedTabs } from "@/components/radar/feed-tabs";
import { RadarClient } from "@/components/radar/radar-client";
import { RadarError, RadarSkeleton } from "@/components/radar/radar-states";

export const metadata: Metadata = { title: "Long Tail Radar | Tailfolio" };

const isFeed = (v: string | undefined): v is Feed => !!v && (FEEDS as readonly string[]).includes(v);

export default async function RadarPage({ searchParams }: { searchParams: Promise<{ feed?: string }> }) {
  const { feed: raw } = await searchParams;
  const feed: Feed = isFeed(raw) ? raw : "trending";

  return (
    <div className="space-y-5">
      <RadarHero />
      <FeedTabs active={feed} />
      {/* key → tab switches show the skeleton while the new feed streams in */}
      <Suspense key={feed} fallback={<RadarSkeleton />}>
        <RadarFeed feed={feed} />
      </Suspense>
      <p className="pt-2 text-center text-xs text-muted md:hidden">Powered by CoinGecko</p>
    </div>
  );
}

async function RadarFeed({ feed }: { feed: Feed }) {
  try {
    const tokens = await getRadarTokens(feed);
    return <RadarClient key={feed} tokens={tokens} updatedAt={Date.now()} />;
  } catch (e) {
    const message = e instanceof CoinGeckoError && e.status === 429 ? "CoinGecko is rate-limiting us. Give it a few seconds." : "We couldn’t reach CoinGecko. Check your API key and try again.";
    return <RadarError message={message} />;
  }
}
