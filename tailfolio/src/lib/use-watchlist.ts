"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { RadarToken, WatchItem } from "./types";

const KEY = "tailfolio:watchlist:v1";
const MAX_ITEMS = 60;
const EMPTY: WatchItem[] = [];

// Tiny external store over localStorage: shared across components and synced across tabs.
let cachedRaw: string | null = null;
let cachedValue: WatchItem[] = EMPTY;
const listeners = new Set<() => void>();

function read(): WatchItem[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    cachedValue = raw ? (JSON.parse(raw) as WatchItem[]) : EMPTY;
  } catch {
    cachedValue = EMPTY;
  }
  return cachedValue;
}

function write(items: WatchItem[]) {
  try {
    const raw = JSON.stringify(items);
    window.localStorage.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    /* storage unavailable (private mode or quota exceeded): keep in-memory value only */
  }
  cachedValue = items;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const subscribeNoop = () => () => {};

export function useWatchlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  // false during SSR/hydration so pages can avoid flashing an empty state
  const ready = useSyncExternalStore(subscribeNoop, () => true, () => false);

  const has = useCallback((mint: string) => items.some((i) => i.mint === mint), [items]);

  const toggle = useCallback((token: RadarToken) => {
    const current = read();
    if (current.some((i) => i.mint === token.mint)) {
      write(current.filter((i) => i.mint !== token.mint));
    } else {
      write([{ ...token, addedAt: Date.now() }, ...current].slice(0, MAX_ITEMS));
    }
  }, []);

  const remove = useCallback((mint: string) => write(read().filter((i) => i.mint !== mint)), []);

  return { items, ready, has, toggle, remove };
}
