# Tailfolio

**Every token you hold. Every token worth finding.**

Tailfolio is a Solana portfolio tracker and discovery app built around CoinGecko data. Connect a wallet (or paste any address) to see every token you hold, from SOL to tokenized stocks, priced live. Then explore the long tail: new, trending and high-activity tokens, with a full in-app terminal for each one.

Built for the **CoinGecko API x Superteam "Long Tail" hackathon**, Consumer Apps track.

| | |
| --- | --- |
| Live app | _add your deployed URL before submitting_ |
| Demo video (max 3 min) | _add your YouTube, Loom or X link before submitting_ |
| X post | _[add your post link (tag @coingecko_api and @superteam)](https://x.com/simnojie/status/2128440216595931363?a=f3kYMFApvQSLGvceRsc&s=20)_ |

<!--
Add 2 to 4 real screenshots or GIFs here once you have captured them from the live app with your own API key:

![Portfolio](tailfolio/docs/screenshots/portfolio.png)
![Long Tail Radar](tailfolio/docs/screenshots/radar.png)
![Token terminal](tailfolio/docs/screenshots/terminal.png)
![AI assistant](tailfolio/docs/screenshots/assistant.png)
-->

## Why Tailfolio

Many wallet apps only price well-known tokens, so the rest of your wallet shows up as unpriced or missing. Tailfolio prices every SPL and Token-2022 token it can find in CoinGecko's on-chain data, then helps you discover what is moving beyond the top 100. It is built to be understood without crypto jargon: clear numbers, plain-language states, and one-tap actions.

## Features

- **Portfolio**: connect any Solana wallet (or preview any address, read-only) to see SPL and Token-2022 balances, including tokenized stocks, priced live. Total value, 24h change, allocation chart, 7D/30D performance, search, sorting and a shareable image card.
- **Long Tail Radar**: Trending, New pools and Top volume feeds with filters for market cap, volume, liquidity, age and 24h change, plus a dedicated long-tail mode. Auto-refreshes every 60 seconds.
- **Token page and terminal**: for every Solana token, a candlestick or line chart with volume (1m to 1d), infinite history scroll, a pool selector, buy/sell pressure and activity stats, a live trades feed with filters, and a list of pools. Your chart settings and chosen pool are remembered.
- **Portfolio health**: a daily snapshot under your balance. It shows a short factual brief, what you hold (core assets, stablecoins, stocks, other tokens), how concentrated you are, today's best and weakest movers, and a risk check on your largest other tokens. Everything comes from your live holdings and CoinGecko data, and an Ask AI button explains it in plain language.
- **Tokenized stocks**: a Crypto | Stocks switch at the top of the Radar lists stocks and ETFs that trade on Solana (such as xStocks) with price, 24h and 7d change, market cap and volume, each opening the full token page with chart, risk check and watchlist. Stocks held in a connected wallet are labelled on the Portfolio page, with a Crypto | Stocks split and an All/Crypto/Stocks filter.
- **Risk check**: every Solana token page opens with a plain-language verdict (lower, medium or high risk) built from liquidity, token age, trading activity, buyers vs sellers, holder concentration, creator controls (mint and freeze authority), the honeypot flag and the GeckoTerminal score, each explained in one sentence. Radar cards warn about thin liquidity, brand-new pools and hype volume, and the assistant can run the same check on request. It never says a token is safe.
- **Watchlist and price alerts**: save tokens with one tap (with Undo), see live prices, and set above or below alerts with in-app and browser notifications.
- **AI assistant**: ask about your portfolio, the Radar or any token. Answers come from live CoinGecko tool results, say when no live data was used, and admit when there is not enough data.
- **Shareable**: every token page has its own social preview card (logo, price, 24h change, risk level and a mini chart), so a link posted on X or Telegram shows the live picture. The portfolio also has a share image.

## How CoinGecko API is used

CoinGecko data is the core of the product: every price, chart, ranking, pool and trade in the app comes from it. All requests are made server-side with the Pro API (`x-cg-pro-api-key`) in `tailfolio/src/lib/coingecko.ts`; the API key never reaches the browser. Responses are cached with short revalidation windows, and rate limits (HTTP 429) are surfaced as friendly retry messages.

| Endpoint | Used for |
| --- | --- |
| `/simple/price` | SOL price and 24h change |
| `/onchain/simple/networks/solana/token_price/{mints}` | Live price and 24h change for every held token |
| `/onchain/networks/solana/tokens/multi/{mints}` | Token names and logos, live watchlist refresh |
| `/onchain/networks/solana/trending_pools`, `/new_pools`, `/pools` | Radar feeds: Trending, New pools, Top volume |
| `/onchain/search/pools` | Token search (Radar and assistant) |
| `/onchain/networks/solana/tokens/{mint}`, `/info`, `/pools` | Token page stats, description, pool list and per-window activity, plus the risk check (holders, creator controls, honeypot flag, GeckoTerminal score) |
| `/onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` | Terminal candles, portfolio performance history |
| `/onchain/networks/solana/pools/{pool}/trades` | Live trades feed |
| `/coins/{id}`, `/coins/markets`, `/coins/{id}/market_chart` | Token pages by CoinGecko id, market comparisons, history for established coins |
| `/coins/markets?category=tokenized-stock` (falls back to `xstocks-ecosystem`) and `/coins/{id}` | Tokenized stocks feed: market data plus each token's Solana mint |

## How Solana is used

- **Wallets**: `@solana/wallet-adapter` with Wallet Standard auto-detection (Phantom, Solflare, Backpack and others). Connecting is read-only: Tailfolio never requests signatures or transactions.
- **Onchain balances**: Solana JSON-RPC (`getBalance`, `getTokenAccountsByOwner` with `jsonParsed` for both the Token and Token-2022 programs), so every SPL balance and tokenized stock is found without an indexer.
- **Onchain market data**: DEX pools, liquidity, candles and trades for Solana tokens come from CoinGecko's on-chain endpoints.
- **Explorer links**: transactions and wallets in the trades feed link to Solscan.

## Built during the hackathon

Tailfolio was built during the hackathon window (1 to 15 December 2026). The repository history starts on 2 December 2026, and every feature listed above was built in this window.

## AI assistant

The assistant uses Google Gemini with function calling over the same CoinGecko-backed tools the app uses (portfolio, Radar, token search, market data). It is instructed to answer only from tool results, to say so plainly when data is missing, and never to give buy or sell instructions. Each answer shows whether live CoinGecko data was used.

## Tech stack

Next.js 15 (App Router) and React 19, TypeScript, Tailwind CSS 4, Recharts, TradingView Lightweight Charts, Framer Motion, Solana wallet adapter and web3.js, Google Generative AI SDK. Deployed on Vercel.

## Getting started

Prerequisites: Node 20+ and [pnpm](https://pnpm.io).

```bash
cd tailfolio
pnpm install
cp .env.example .env.local   # then fill in your keys
pnpm dev                     # http://localhost:3000
```

Other scripts: `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm start`.

### Environment variables

All variables are server-only and none use the `NEXT_PUBLIC_` prefix. Never commit `.env.local`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | Yes | CoinGecko Pro or Analyst key (on-chain endpoints need a paid plan) |
| `COINGECKO_API_BASE` / `COINGECKO_API_HEADER` | No | Override the host and header (defaults to the Pro host and `x-cg-pro-api-key`) |
| `SOLANA_RPC_URL` | Recommended | Dedicated mainnet RPC (Helius, Triton, etc.). The public endpoint is rate-limited |
| `GEMINI_API_KEY` | For the assistant | Google Gemini key. Get one free at https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | No | Model override (defaults to `gemini-3.5-flash-lite`) |
| `SITE_URL` | No | Public URL used for social share images. On Vercel it falls back to the production domain |

### Deploy

Import the repository into Vercel, set **Root Directory** to `tailfolio`, add the environment variables above, and deploy.

## Project structure

```
tailfolio/
  src/
    app/          routes: portfolio (/), radar, watchlist, assistant, token/[id]
      api/        portfolio, tokens, chat, share, terminal (ohlcv, trades, pools)
    components/   portfolio, radar, token, terminal, watchlist, tokens, alerts, share, assistant, brand
    lib/          coingecko.ts (server-only API client), portfolio, assistant-tools, hooks and stores
```

## Known limitations

- Portfolio performance history is estimated from current balances and historical prices (top 8 holdings). It is not transaction-accurate.
- Watchlist, alerts, chart settings and chat history live in the browser. Alerts only fire while a tab is open.
- The chat rate limiter is in-memory per server instance. Use Upstash or Redis for multi-instance deployments.
- Trades cover roughly the last 24 hours, and the terminal uses polling (a few seconds) rather than a live stream.

## Data attribution

Market data is powered by [CoinGecko API](https://www.coingecko.com/en/api) and on-chain data by [GeckoTerminal](https://www.geckoterminal.com). Linked credits ("Powered by CoinGecko API" and "On-chain data provided by GeckoTerminal") appear in the site footer on every page and directly under the token chart; the AI assistant links its live-data note, and the share image carries the credit as text. Tailfolio is an independent project and is not endorsed by or affiliated with CoinGecko. Tailfolio is for information only and is not financial advice.
