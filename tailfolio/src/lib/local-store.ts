"use client";

/** Generic localStorage-backed list store for useSyncExternalStore (stable snapshots, cross-tab sync). */
export function createLocalStore<T>(key: string) {
  const EMPTY: T[] = [];
  let cachedRaw: string | null = null;
  let cached: T[] = EMPTY;
  const listeners = new Set<() => void>();

  const read = (): T[] => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === cachedRaw) return cached;
      cachedRaw = raw;
      cached = raw ? (JSON.parse(raw) as T[]) : EMPTY;
    } catch {
      cached = EMPTY;
    }
    return cached;
  };

  const write = (items: T[]) => {
    try {
      const raw = JSON.stringify(items);
      window.localStorage.setItem(key, raw);
      cachedRaw = raw;
    } catch {
      /* storage unavailable — keep in-memory value */
    }
    cached = items;
    listeners.forEach((l) => l());
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => e.key === key && listener();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { read, write, subscribe, getServerSnapshot: () => EMPTY };
}
