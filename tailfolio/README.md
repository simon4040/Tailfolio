# Tailfolio

**Every token you hold. Every token worth finding.** Mainnet only · built for the CoinGecko × Superteam Long Tail hackathon.

## Features
- **Portfolio**: connect any Solana wallet to see SPL and Token-2022 balances (including tokenized stocks) priced live from CoinGecko on-chain data, with 24h change, an allocation chart, 7D/30D performance, search, sorting and a shareable image card. You can also preview any wallet address read-only without connecting.
- **Long Tail Radar**: Trending, New pools and Top volume feeds with filters for market cap, volume, liquidity, age and 24h change, plus sorting and a dedicated long tail mode.
- **Token detail**: an in-app page for any token with price, 24h and 7d change, a 7D/30D price chart, market cap, volume, liquidity, supply and a short description. Open it from a Radar or Watchlist card by clicking the token name, or go to `/token/<coingecko-id>` (for example `/token/bonk`) or `/token/<solana-mint>`.
- **Token terminal**: on every Solana token page, a candlestick or line chart with volume, 1m to 1d timeframes, infinite history scroll, a pool selector, buy/sell pressure and activity stats, a live trades feed with filters, and a pools list. Live updates can be paused. Your chart settings, timeframe, filters and chosen pool are remembered in the browser.
- **Watchlist**: tokens are saved locally, refreshed live, and can be added or removed from Portfolio and Radar.
- **Price alerts**: set above or below targets on watched tokens and get in-app toasts and optional browser notifications while the app is open.
- **AI assistant**: a floating chat and a dedicated `/assistant` page that answer questions using live portfolio, Radar, search and market data.

## Setup
```bash
pnpm install
cp .env.example .env.local   # fill in keys (all server-only)
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm build
```
Requires Node 20+.

| Variable | Purpose |
| --- | --- |
| `COINGECKO_API_KEY` | CoinGecko key (on-chain endpoints need a paid plan) |
| `COINGECKO_API_BASE` / `COINGECKO_API_HEADER` | Override for demo keys (`https://api.coingecko.com/api/v3`, `x-cg-demo-api-key`) |
| `SOLANA_RPC_URL` | Dedicated mainnet RPC (Helius, Triton, etc.). The public endpoint is rate-limited |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | AI assistant powered by Google Gemini (model optional, defaults to `gemini-3.5-flash-lite`). Get a free key at https://aistudio.google.com/apikey |
| `SITE_URL` | Optional. Public URL of your deployment, used for absolute social share images (X, Telegram, etc.). On Vercel it falls back to the production domain automatically |

No secret uses the `NEXT_PUBLIC_` prefix; the browser only talks to this app's own `/api/*` routes.

## Branding
The logo, wordmark, browser icons (`src/app/icon.svg`, `apple-icon.tsx`, `favicon.ico`) and the social share card (`opengraph-image.tsx`, `twitter-image.tsx`, `src/lib/og-card.tsx`) are generated in code. The mark lives in `src/components/brand/logo.tsx`.

## Architecture
```
src/
  app/
    page.tsx · radar/ · watchlist/ · assistant/   routes (Radar is a Server Component)
    api/portfolio · portfolio/history · tokens · chat · share/portfolio
  components/  portfolio · radar · watchlist · tokens (shared card) · alerts · share · assistant
  lib/         coingecko.ts (server-only client) · portfolio*.ts · assistant-tools.ts · local-store / use-* hooks
```
Notes
- Portfolio history is **estimated** from current balances × historical prices (top 8 holdings; the rest held flat). It is not transaction-accurate.
- Alerts, watchlist and chat state live in the browser; alerts only fire while a tab is open.
- The rate limiter on `/api/chat` is in-memory. Use Upstash or Redis for multi-instance deployments.

## Deploy
Push to GitHub, import into Vercel, add the env vars above, deploy.

## shadcn/ui
`pnpm dlx shadcn@latest init` if you want to swap the hand-rolled dialogs for shadcn primitives.
