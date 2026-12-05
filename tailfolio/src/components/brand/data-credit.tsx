import Image from "next/image";

/**
 * Data attribution required by the CoinGecko API terms and brand guide:
 * market data is credited to CoinGecko API, on-chain data to GeckoTerminal, each linked to its source.
 * The official logos (dark-background versions) live in /public/brand. Text stays at 12px or larger.
 */
const UTM = "utm_source=tailfolio&utm_medium=referral";
const COINGECKO_URL = `https://www.coingecko.com/en/api?${UTM}`;
const GECKOTERMINAL_URL = `https://www.geckoterminal.com?${UTM}`;

const linkCls = "inline-flex items-center rounded-md opacity-90 transition hover:opacity-100 focus-visible:opacity-100";

interface Props {
  /** "coingecko": market data only. "both": market and on-chain data (most screens). */
  source?: "coingecko" | "both";
  /** "compact" is used directly under charts. */
  size?: "default" | "compact";
  className?: string;
}

export function DataCredit({ source = "both", size = "default", className = "" }: Props) {
  const h = size === "compact" ? "h-5" : "h-6";
  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-2 text-xs text-muted ${className}`}>
      <span>Powered by</span>
      <a href={COINGECKO_URL} target="_blank" rel="noopener noreferrer" className={linkCls} aria-label="Powered by CoinGecko API">
        <Image src="/brand/coingecko-api.png" alt="CoinGecko API" width={2000} height={363} sizes="140px" className={`${h} w-auto`} />
      </a>
      {source === "both" && (
        <>
          <span aria-hidden className="hidden text-border sm:inline">
            |
          </span>
          <span>On-chain data provided by</span>
          <a href={GECKOTERMINAL_URL} target="_blank" rel="noopener noreferrer" className={linkCls} aria-label="On-chain data provided by GeckoTerminal">
            <Image src="/brand/geckoterminal.png" alt="GeckoTerminal" width={2003} height={381} sizes="140px" className={`${h} w-auto`} />
          </a>
        </>
      )}
    </div>
  );
}
