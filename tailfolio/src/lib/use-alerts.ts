"use client";

import { useCallback, useSyncExternalStore } from "react";
import { createLocalStore } from "./local-store";
import type { PriceAlert, RadarToken } from "./types";

const MAX_ALERTS = 20;
const store = createLocalStore<PriceAlert>("tailfolio:alerts:v1");

let seq = 0;

export function addAlert(token: RadarToken, condition: PriceAlert["condition"], target: number) {
  const alert: PriceAlert = {
    id: `a${Date.now()}-${seq++}`,
    mint: token.mint,
    symbol: token.symbol,
    name: token.name,
    logo: token.logo,
    condition,
    target,
    createdAt: Date.now(),
  };
  store.write([alert, ...store.read()].slice(0, MAX_ALERTS));
}

export function removeAlert(id: string) {
  store.write(store.read().filter((a) => a.id !== id));
}

export function markAlertTriggered(id: string, price: number) {
  store.write(store.read().map((a) => (a.id === id ? { ...a, triggeredAt: Date.now(), triggeredPrice: price } : a)));
}

export function useAlerts() {
  const alerts = useSyncExternalStore(store.subscribe, store.read, store.getServerSnapshot);
  const activeCount = useCallback((mint: string) => alerts.filter((a) => a.mint === mint && !a.triggeredAt).length, [alerts]);
  return { alerts, activeCount };
}
