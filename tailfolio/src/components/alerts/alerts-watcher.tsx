"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing } from "lucide-react";
import { formatTokenPrice } from "@/lib/format";
import type { PriceAlert, RadarToken } from "@/lib/types";
import { markAlertTriggered, useAlerts } from "@/lib/use-alerts";

const POLL_MS = 60_000;

interface Toast {
  id: string;
  title: string;
  body: string;
}

/** Mounted once in the layout: polls prices for active alerts and fires toasts / browser notifications. */
export function AlertsWatcher() {
  const { alerts } = useAlerts();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const alertsRef = useRef<PriceAlert[]>(alerts);

  useEffect(() => {
    alertsRef.current = alerts;
  }, [alerts]);

  const activeKey = useMemo(
    () => [...new Set(alerts.filter((a) => !a.triggeredAt).map((a) => a.mint))].join(","),
    [alerts],
  );

  useEffect(() => {
    if (!activeKey) return;
    let cancelled = false;

    const fire = (a: PriceAlert, price: number) => {
      const title = `${a.symbol} ${a.condition === "above" ? "rose above" : "fell below"} ${formatTokenPrice(a.target)}`;
      const body = `Now ${formatTokenPrice(price)}`;
      const id = `${a.id}-t`;
      setToasts((t) => [...t, { id, title, body }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 9000);
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(title, { body });
      } catch {
        /* notifications unavailable */
      }
    };

    const check = async () => {
      try {
        const res = await fetch(`/api/tokens?mints=${activeKey}`);
        if (!res.ok || cancelled) return;
        const { tokens } = (await res.json()) as { tokens: RadarToken[] };
        const prices = new Map(tokens.map((t) => [t.mint, t.priceUsd]));
        for (const a of alertsRef.current) {
          if (a.triggeredAt) continue;
          const price = prices.get(a.mint);
          if (price == null) continue;
          if (a.condition === "above" ? price >= a.target : price <= a.target) {
            markAlertTriggered(a.id, price);
            fire(a, price);
          }
        }
      } catch {
        /* transient network error — try again next tick */
      }
    };

    void check();
    const id = setInterval(() => void check(), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [activeKey]);

  return (
    <div className="pointer-events-none fixed inset-x-4 top-20 z-[80] flex flex-col items-end gap-2 md:left-auto md:right-6 md:w-80">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-amber-300/25 bg-surface/95 p-4 shadow-2xl backdrop-blur-xl"
          >
            <BellRing className="mt-0.5 size-4 shrink-0 text-amber-300" />
            <div className="min-w-0 text-sm">
              <p className="font-medium">{t.title}</p>
              <p className="text-xs text-muted">{t.body}</p>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
