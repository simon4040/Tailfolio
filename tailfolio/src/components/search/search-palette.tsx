"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bot, Clock, CornerDownLeft, GitCompareArrows, Landmark, Radar, Search, Star, X } from "lucide-react";
import { TokenLogo } from "@/components/tokens/token-card";
import { formatCompactUsd, formatPct, formatTokenPrice } from "@/lib/format";
import { quickFlags } from "@/lib/risk";
import type { RadarToken, StockToken } from "@/lib/types";
import { prefetchApi, useApi } from "@/lib/use-api";

export const OPEN_SEARCH_EVENT = "tailfolio:open-search";

/** A token chosen from the palette in "pick" mode (used by the comparison page). */
export interface PickedToken {
  mint: string;
  symbol: string;
  name: string;
  logo: string | null;
}
/** Dispatch this event with a `pick` handler to reuse the palette as a token picker instead of a navigator. */
export function openTokenPicker(onPick: (t: PickedToken) => void, title = "Add a token") {
  window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT, { detail: { onPick, title } }));
}

const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const RECENT_KEY = "tailfolio:search:recent";
const MAX_RECENT = 6;

interface Entry {
  key: string;
  href: string;
  symbol: string;
  name: string;
  logo: string | null;
  priceUsd: number | null;
  change24h: number | null;
  sub: string;
  flags: string[];
  kind: "token" | "stock" | "mint";
  /** Solana mint, when known (needed to pick a token for comparison) */
  mint?: string;
}

interface Recent {
  href: string;
  symbol: string;
  name: string;
  logo: string | null;
}

const SHORTCUTS = [
  { href: "/radar", label: "Long Tail Radar", hint: "New, trending and high-volume tokens", icon: Radar },
  { href: "/radar?feed=stocks", label: "Tokenized stocks", hint: "Stocks and ETFs on Solana", icon: Landmark },
  { href: "/compare", label: "Compare tokens", hint: "Side-by-side performance and risk", icon: GitCompareArrows },
  { href: "/watchlist", label: "Watchlist", hint: "Your saved tokens and alerts", icon: Star },
  { href: "/assistant", label: "AI assistant", hint: "Ask about your portfolio or any token", icon: Bot },
] as const;

function readRecent(): Recent[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as Recent[];
    return Array.isArray(raw) ? raw.slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecent(item: Recent) {
  try {
    const next = [item, ...readRecent().filter((r) => r.href !== item.href)].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
}

const tokenEntry = (t: RadarToken): Entry => ({
  key: `t:${t.mint}`,
  href: `/token/${t.mint}`,
  symbol: t.symbol,
  name: t.name,
  logo: t.logo,
  priceUsd: t.priceUsd,
  change24h: t.change24h,
  sub: t.liquidityUsd > 0 ? `${formatCompactUsd(t.liquidityUsd)} liquidity` : "Solana token",
  flags: quickFlags(t),
  kind: "token",
  mint: t.mint,
});

const stockEntry = (s: StockToken): Entry => ({
  key: `s:${s.id}`,
  href: `/token/${s.id}`,
  symbol: s.symbol.toUpperCase(),
  name: s.name,
  logo: s.logo,
  priceUsd: s.priceUsd,
  change24h: s.change24h,
  sub: s.marketCapUsd ? `${formatCompactUsd(s.marketCapUsd)} market cap` : "Tokenized stock",
  flags: [],
  kind: "stock",
  mint: s.mint,
});

export function SearchPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pickMode, setPickMode] = useState<{ title: string; onPick: (t: PickedToken) => void } | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<Recent[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const close = useCallback(() => setOpen(false), []);

  // Open from anywhere: Ctrl/Cmd+K, "/" (outside inputs), or the header button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPickMode(null);
        setOpen((v) => !v);
      } else if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setPickMode(null);
        setOpen(true);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ onPick?: (t: PickedToken) => void; title?: string } | null>).detail;
      setPickMode(d?.onPick ? { title: d.title ?? "Add a token", onPick: d.onPick } : null);
      setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
    };
  }, []);

  // Reset state, load recents, warm the stocks list and lock page scroll while open.
  useEffect(() => {
    if (!open) return;
    setQuery("");
    setDebounced("");
    setActive(0);
    setRecent(readRecent());
    prefetchApi("/api/stocks");
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim()), 220);
    return () => clearTimeout(id);
  }, [query]);

  const searching = debounced.length >= 2;
  const search = useApi<{ tokens: RadarToken[] }>(open && searching ? `/api/search?q=${encodeURIComponent(debounced)}` : null);
  const stocksApi = useApi<{ stocks: StockToken[] }>(open && searching ? "/api/stocks" : null);

  const entries = useMemo<Entry[]>(() => {
    if (!searching) return [];
    const q = debounced.toLowerCase();
    const stocks = (stocksApi.data?.stocks ?? [])
      .filter((s) => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map(stockEntry);
    const tokens = (search.data?.tokens ?? []).map(tokenEntry);
    const list = [...stocks, ...tokens];
    if (MINT_RE.test(debounced) && !tokens.some((t) => t.href === `/token/${debounced}`)) {
      list.push({ key: `m:${debounced}`, href: `/token/${debounced}`, symbol: "Open by address", name: debounced, logo: null, priceUsd: null, change24h: null, sub: "Solana mint", flags: [], kind: "mint", mint: debounced });
    }
    return list;
  }, [debounced, searching, search.data, stocksApi.data]);

  // Idle list: recents first, then shortcuts. Everything is one keyboard-navigable list.
  const idleItems = useMemo(
    () => pickMode ? [] : [
      ...recent.map((r) => ({ key: `r:${r.href}`, href: r.href, recent: r })),
      ...SHORTCUTS.map((s) => ({ key: `n:${s.href}`, href: s.href, shortcut: s })),
    ],
    [recent, pickMode],
  );
  const total = searching ? entries.length : idleItems.length;

  useEffect(() => setActive(0), [debounced, searching]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (href: string, remember?: Recent) => {
    if (remember) saveRecent(remember);
    close();
    router.push(href);
  };
  const goEntry = (e: Entry) => {
    if (pickMode) {
      if (!e.mint) return;
      pickMode.onPick({ mint: e.mint, symbol: e.symbol, name: e.name, logo: e.logo });
      close();
      return;
    }
    go(e.href, e.kind === "mint" ? undefined : { href: e.href, symbol: e.symbol, name: e.name, logo: e.logo });
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (total ? (i + 1) % total : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (total ? (i - 1 + total) % total : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (searching) {
        const picked = entries[active];
        if (picked) goEntry(picked);
      } else {
        const picked = idleItems[active];
        if (picked) go(picked.href);
      }
    }
  };

  const loading = searching && search.fetching && !search.data;
  const failed = searching && !!search.error && !search.data;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="search"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/60 px-3 pt-3 backdrop-blur-sm sm:pt-[12vh]"
          onMouseDown={(e) => e.target === e.currentTarget && close()}
          role="dialog"
          aria-modal="true"
          aria-label="Search tokens"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="flex max-h-[85dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="size-5 shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onInputKey}
                placeholder={pickMode ? "Add a token to compare" : "Search any Solana token, stock or paste a mint"}
                aria-label="Search tokens"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
              />
              <kbd className="hidden rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted sm:block">Esc</kbd>
              <button onClick={close} aria-label="Close search" className="grid size-11 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-border hover:text-fg active:scale-95 sm:hidden">
                <X className="size-5" />
              </button>
            </div>

            <ul ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2" role="listbox">
              {!searching && pickMode && (
                <li className="px-3 py-8 text-center text-sm text-muted" role="presentation">
                  {pickMode.title}. Type a name, ticker or paste a mint address.
                </li>
              )}
              {!searching && !pickMode && (
                <>
                  {recent.length > 0 && <SectionLabel icon={Clock}>Recent</SectionLabel>}
                  {recent.map((r, i) => (
                    <Row key={`r:${r.href}`} index={i} active={active === i} onHover={() => setActive(i)} onPick={() => go(r.href, r)}>
                      <TokenLogo src={r.logo} symbol={r.symbol} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{r.symbol}</span>
                        <span className="block truncate text-xs text-muted">{r.name}</span>
                      </span>
                      <ArrowRight className="size-4 shrink-0 text-muted" />
                    </Row>
                  ))}
                  <SectionLabel>Explore</SectionLabel>
                  {SHORTCUTS.map((s, j) => {
                    const i = recent.length + j;
                    return (
                      <Row key={s.href} index={i} active={active === i} onHover={() => setActive(i)} onPick={() => go(s.href)}>
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-border text-muted">
                          <s.icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{s.label}</span>
                          <span className="block truncate text-xs text-muted">{s.hint}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-muted" />
                      </Row>
                    );
                  })}
                </>
              )}

              {searching && loading && entries.length === 0 && (
                <li className="space-y-2 p-2" aria-label="Searching">
                  {[0, 1, 2].map((n) => (
                    <div key={n} className="flex items-center gap-3">
                      <div className="size-9 animate-pulse rounded-full bg-border/70" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 w-28 animate-pulse rounded bg-border/70" />
                        <div className="h-3 w-40 animate-pulse rounded bg-border/50" />
                      </div>
                    </div>
                  ))}
                </li>
              )}

              {searching && entries.map((e, i) => (
                <Row key={e.key} index={i} active={active === i} onHover={() => setActive(i)} onPick={() => goEntry(e)}>
                  {e.kind === "mint" ? (
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-border text-muted">
                      <CornerDownLeft className="size-4" />
                    </span>
                  ) : (
                    <TokenLogo src={e.logo} symbol={e.symbol} size={36} />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-medium">{e.symbol}</span>
                      {e.kind === "stock" && <span className="shrink-0 rounded bg-sky-400/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">Stock</span>}
                      {e.flags[0] && <span className="shrink-0 rounded-full bg-amber-300/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">{e.flags[0]}</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">{e.kind === "mint" ? e.name : `${e.name} · ${e.sub}`}</span>
                  </span>
                  {e.priceUsd != null && (
                    <span className="shrink-0 text-right text-sm tabular-nums">
                      {formatTokenPrice(e.priceUsd)}
                      {e.change24h != null && <span className={`block text-xs ${e.change24h >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(e.change24h)}</span>}
                    </span>
                  )}
                </Row>
              ))}

              {searching && !loading && !failed && entries.length === 0 && (
                <li className="px-4 py-10 text-center">
                  <p className="font-medium">No tokens found for “{debounced}”</p>
                  <p className="mt-1 text-sm text-muted">Try the ticker, the full name, or paste the token&apos;s mint address.</p>
                </li>
              )}
              {failed && (
                <li className="px-4 py-10 text-center">
                  <p className="font-medium">{search.error}</p>
                  <button onClick={() => void search.refresh()} className="mt-3 h-11 rounded-xl bg-fg px-4 text-sm font-medium text-bg transition active:scale-95">
                    Try again
                  </button>
                </li>
              )}
            </ul>

            <div className="hidden items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-[11px] text-muted sm:flex">
              <span className="flex items-center gap-3">
                <span>
                  <kbd className="rounded border border-border px-1">↑</kbd> <kbd className="rounded border border-border px-1">↓</kbd> to move
                </span>
                <span>
                  <kbd className="rounded border border-border px-1">Enter</kbd> to open
                </span>
              </span>
              <span>Search by name, ticker or mint</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SectionLabel({ children, icon: Icon }: { children: React.ReactNode; icon?: typeof Clock }) {
  return (
    <li className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wider text-muted" aria-hidden>
      {Icon && <Icon className="size-3.5" />}
      {children}
    </li>
  );
}

function Row({ index, active, onHover, onPick, children }: { index: number; active: boolean; onHover: () => void; onPick: () => void; children: React.ReactNode }) {
  return (
    <li data-index={index} role="option" aria-selected={active}>
      <button
        type="button"
        onMouseMove={onHover}
        onClick={onPick}
        className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors active:scale-[0.99] ${active ? "bg-border/80" : "hover:bg-border/50"}`}
      >
        {children}
      </button>
    </li>
  );
}
