# Tailfolio

**Your Solana portfolio, powered by the long tail.** Mainnet only · built for the CoinGecko × Superteam Long Tail hackathon.

## Features
- **Portfolio** — connect any Solana wallet; SPL + Token-2022 balances (incl. tokenized stocks) priced live via CoinGecko on-chain data, 24h change, allocation donut, 7D/30D performance chart, search + sort, shareable image card.
- **Long Tail Radar** — Trending / New pools / Top volume feeds with filters (market cap, volume, liquidity, age, 24h change), sorting and a "long tail" mode.
- **Watchlist** — saved locally, refreshed live, add/remove from Portfolio and Radar.
- **Price alerts** — above/below targets on watched tokens; toasts + optional browser notifications while the app is open.
- **AI assistant** — floating chat + `/assistant`; answers from live portfolio, Radar, search and market data tools.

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
| `SOLANA_RPC_URL` | Dedicated mainnet RPC (Helius, Triton…) — the public endpoint is rate-limited |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | AI assistant (model optional) |

No secret uses the `NEXT_PUBLIC_` prefix; the browser only talks to this app's own `/api/*` routes.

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
- The rate limiter on `/api/chat` is in-memory — swap for Upstash/Redis for multi-instance deploys.

## Deploy
Push to GitHub, import into Vercel, add the env vars above, deploy.

## shadcn/ui
`pnpm dlx shadcn@latest init` if you want to swap the hand-rolled dialogs for shadcn primitives.
