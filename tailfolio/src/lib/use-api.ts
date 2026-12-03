"use client";

import { useCallback, useEffect, useReducer, useState } from "react";

/**
 * Tiny stale-while-revalidate fetch hook.
 * - Responses are cached per URL for the session, so switching back to a view is instant.
 * - In-flight requests are shared between components.
 * - Optional polling that pauses while the tab is hidden and refreshes the moment it returns.
 */
const cache = new Map<string, { data: unknown; at: number }>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_ENTRIES = 120;

async function request(url: string): Promise<unknown> {
  let p = inflight.get(url);
  if (!p) {
    p = fetch(url)
      .then(async (res) => {
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? `Request failed (${res.status})`);
        }
        return res.json();
      })
      .finally(() => inflight.delete(url));
    inflight.set(url, p);
  }
  return p;
}

/** Fire-and-forget request that only fills the cache (used to warm data before navigation). */
export function prefetchApi(url: string) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < 15_000) return;
  void request(url)
    .then((data) => {
      cache.delete(url);
      cache.set(url, { data, at: Date.now() });
      if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    })
    .catch(() => {});
}

export function useApi<T>(url: string | null, { refreshMs = 0 }: { refreshMs?: number } = {}) {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);

  const refresh = useCallback(async () => {
    if (!url) return;
    setFetching(true);
    try {
      const data = await request(url);
      cache.delete(url);
      cache.set(url, { data, at: Date.now() });
      if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
      setError(null);
      bump();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setFetching(false);
    }
  }, [url]);

  useEffect(() => {
    setError(null);
    void refresh();
    if (!refreshMs) return;
    const visibleRefresh = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const id = setInterval(visibleRefresh, refreshMs);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [refresh, refreshMs]);

  const entry = url ? cache.get(url) : undefined;
  return { data: entry?.data as T | undefined, updatedAt: entry?.at ?? null, error, fetching, refresh };
}

const failed = new Set<string>();

/**
 * Fetches several URLs in parallel through the same shared cache. Results appear as they arrive,
 * and one failing URL never blocks the others. `get` returns undefined until a URL has loaded.
 */
export function useApiMany<T>(urls: string[]) {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const key = urls.join("\n");

  useEffect(() => {
    let alive = true;
    for (const url of key ? key.split("\n") : []) {
      if (cache.has(url)) continue;
      failed.delete(url);
      request(url)
        .then((data) => {
          cache.set(url, { data, at: Date.now() });
          if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
        })
        .catch(() => failed.add(url))
        .finally(() => {
          if (alive) bump();
        });
    }
    return () => {
      alive = false;
    };
  }, [key]);

  return {
    get: (url: string) => cache.get(url)?.data as T | undefined,
    pending: urls.filter((u) => !cache.has(u) && !failed.has(u)).length,
  };
}
