"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, X } from "lucide-react";
import { formatTokenPrice } from "@/lib/format";
import type { RadarToken } from "@/lib/types";
import { toast } from "@/lib/toast";
import { addAlert } from "@/lib/use-alerts";
import { TokenLogo } from "@/components/tokens/token-card";

const NUDGES = [-25, -10, -5, 5, 10, 25];

/** Rounds to 4 significant digits so prefilled targets stay tidy for tiny prices. */
const tidy = (n: number) => Number(n.toPrecision(4));

export function SetAlertDialog({ token, onClose }: { token: RadarToken | null; onClose: () => void }) {
  const [condition, setCondition] = useState<"above" | "below">("above");
  const [value, setValue] = useState("");

  useEffect(() => {
    if (token) {
      setCondition("above");
      setValue(String(tidy(token.priceUsd * 1.1)));
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [token, onClose]);

  const target = Number(value);
  const valid = Number.isFinite(target) && target > 0;
  const wrongSide = token && valid && (condition === "above" ? target <= token.priceUsd : target >= token.priceUsd);

  const nudge = (pct: number) => {
    if (!token) return;
    setValue(String(tidy(token.priceUsd * (1 + pct / 100))));
    setCondition(pct >= 0 ? "above" : "below");
  };

  const save = () => {
    if (!token || !valid) return;
    addAlert(token, condition, target);
    toast(`Alert set: ${token.symbol} ${condition} ${formatTokenPrice(target)}`, { action: { label: "Manage", href: "/watchlist" } });
    onClose();
  };

  return (
    <AnimatePresence>
      {token && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] grid place-items-end bg-black/60 backdrop-blur-sm sm:place-items-center sm:p-4" onClick={onClose}>
          <motion.div
            role="dialog"
            aria-label={`Set price alert for ${token.symbol}`}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", damping: 30, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border border-border bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-sm sm:rounded-3xl"
          >
            <div className="flex items-center gap-3">
              <TokenLogo src={token.logo} symbol={token.symbol} size={40} />
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-tight">Alert for {token.symbol}</p>
                <p className="text-xs text-muted tabular-nums">Now {formatTokenPrice(token.priceUsd)}</p>
              </div>
              <button onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-border hover:text-fg"><X className="size-4" /></button>
            </div>

            <div className="mt-5 grid grid-cols-2 rounded-xl border border-border p-0.5 text-sm">
              {(["above", "below"] as const).map((c) => (
                <button key={c} onClick={() => setCondition(c)} className={`rounded-[10px] py-2 capitalize transition-colors ${condition === c ? "bg-border text-fg" : "text-muted"}`}>
                  Price {c}
                </button>
              ))}
            </div>

            <label className="mt-3 flex h-12 items-center gap-2 rounded-xl border border-border px-4 focus-within:border-fg/30">
              <span className="text-muted">$</span>
              <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" aria-label="Target price in USD" className="w-full bg-transparent text-lg tabular-nums outline-none" />
            </label>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {NUDGES.map((n) => (
                <button key={n} onClick={() => nudge(n)} className="rounded-lg border border-border px-2.5 py-1 text-xs text-muted tabular-nums hover:bg-border hover:text-fg">
                  {n > 0 ? "+" : "−"}{Math.abs(n)}%
                </button>
              ))}
            </div>

            {wrongSide && <p className="mt-3 text-xs text-amber-300">This target is already {condition === "above" ? "below" : "above"} the current price, so the alert would fire immediately.</p>}

            <button onClick={save} disabled={!valid} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-fg text-sm font-medium text-bg disabled:opacity-30">
              <Bell className="size-4" /> Create alert
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
