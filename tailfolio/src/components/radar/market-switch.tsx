"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Coins, Landmark } from "lucide-react";

export type Market = "crypto" | "stocks";

const OPTIONS: { id: Market; label: string; hint: string; href: string; icon: typeof Coins }[] = [
  { id: "crypto", label: "Crypto", hint: "Solana tokens", href: "/radar", icon: Coins },
  { id: "stocks", label: "Stocks", hint: "Tokenized stocks & ETFs", href: "/radar?feed=stocks", icon: Landmark },
];

/** Top-level switch between the two Radar markets. Large, labelled and easy to hit on a phone. */
export function MarketSwitch({ market }: { market: Market }) {
  return (
    <div className="space-y-2">
      <div role="tablist" aria-label="Market" className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-surface/80 p-1 backdrop-blur sm:inline-grid sm:min-w-[420px]">
        {OPTIONS.map(({ id, label, icon: Icon, href }) => {
          const active = market === id;
          return (
            <Link
              key={id}
              href={href}
              scroll={false}
              role="tab"
              aria-selected={active}
              className={`relative flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-semibold transition-colors active:scale-[0.98] ${active ? "text-bg" : "text-muted hover:text-fg"}`}
            >
              {active && <motion.span layoutId="market-pill" className="absolute inset-0 rounded-xl bg-fg" transition={{ type: "spring", duration: 0.4 }} />}
              <Icon className="relative size-[18px]" />
              <span className="relative">{label}</span>
            </Link>
          );
        })}
      </div>
      <p className="px-1 text-sm text-muted">
        {market === "crypto" ? "Find trending, new and high-volume Solana tokens." : "Stocks and ETFs that trade as tokens on Solana."}
      </p>
    </div>
  );
}
