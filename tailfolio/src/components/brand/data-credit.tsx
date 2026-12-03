/**
 * Data attribution required by the CoinGecko API terms and brand guide:
 * market data is credited to CoinGecko API, on-chain data to GeckoTerminal, each linked to its source.
 * Text size stays at 12px or larger.
 */
const UTM = "utm_source=tailfolio&utm_medium=referral";
const COINGECKO_URL = `https://www.coingecko.com/en/api?${UTM}`;
const GECKOTERMINAL_URL = `https://www.geckoterminal.com?${UTM}`;

const link = "font-medium text-fg/80 underline-offset-4 transition hover:text-fg hover:underline";

interface Props {
  /** "coingecko": market data only. "both": market and on-chain data (most screens). */
  source?: "coingecko" | "both";
  className?: string;
}

export function DataCredit({ source = "both", className = "" }: Props) {
  return (
    <p className={`text-xs leading-relaxed text-muted ${className}`}>
      <a href={COINGECKO_URL} target="_blank" rel="noopener noreferrer" className={link}>
        Powered by CoinGecko API
      </a>
      {source === "both" && (
        <>
          <span aria-hidden> · </span>
          <a href={GECKOTERMINAL_URL} target="_blank" rel="noopener noreferrer" className={link}>
            On-chain data provided by GeckoTerminal
          </a>
        </>
      )}
    </p>
  );
}
