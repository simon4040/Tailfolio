"use client";

import { useCallback, useEffect, useState } from "react";
import type { PortfolioResponse } from "@/lib/types";

const REFRESH_MS = 30_000;

export function usePortfolio(address: string | null) {
  const [data, setData] = useState<PortfolioResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!address) return;
      try {
        const res = await fetch(`/api/portfolio?address=${address}`, { signal });
        const json = (await res.json()) as PortfolioResponse | { error: string };
        if (!res.ok || "error" in json) throw new Error("error" in json ? json.error : "Request failed");
        setData(json);
        setError(null);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [address],
  );

  useEffect(() => {
    setData(null);
    if (!address) return;
    setLoading(true);
    const ctrl = new AbortController();
    void load(ctrl.signal);
    // Skip polling while the tab is hidden and refresh as soon as it comes back.
    const tick = () => {
      if (document.visibilityState === "visible") void load(ctrl.signal);
    };
    const id = setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      ctrl.abort();
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [address, load]);

  return { data, error, loading, retry: () => load() };
}
