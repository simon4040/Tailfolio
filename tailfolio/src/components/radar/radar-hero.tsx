"use client";

import { motion, useReducedMotion } from "framer-motion";

const BLIPS = [
  { x: "62%", y: "24%", delay: 0.4 },
  { x: "30%", y: "38%", delay: 1.6 },
  { x: "72%", y: "58%", delay: 2.8 },
  { x: "44%", y: "72%", delay: 3.9 },
  { x: "20%", y: "62%", delay: 0.9 },
];

export function RadarHero() {
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-surface/70 p-6 backdrop-blur md:p-10">
      <div className="relative z-10 max-w-none sm:max-w-md">
        <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-[11px] text-muted">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
          </span>
          Solana mainnet · CoinGecko on-chain data
        </span>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">
          Long Tail <span className="bg-gradient-to-r from-[#9945ff] to-[#14f195] bg-clip-text text-transparent">Radar</span>
        </h1>
        <p className="mt-3 text-pretty text-muted">Scan new, trending and high-activity Solana tokens before they reach the majors, plus tokenized stocks.</p>
      </div>

      <div aria-hidden className="pointer-events-none absolute -right-24 top-1/2 size-[340px] -translate-y-1/2 opacity-40 md:right-8 md:size-[300px] md:opacity-100">
        {[0, 16, 32].map((inset) => (
          <div key={inset} className="absolute rounded-full border border-fg/10" style={{ inset: `${inset}%` }} />
        ))}
        <div className="absolute left-1/2 top-0 h-full w-px bg-fg/10" />
        <div className="absolute left-0 top-1/2 h-px w-full bg-fg/10" />
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: "conic-gradient(from 0deg, transparent 72%, rgba(20,241,149,0.38) 100%)" }}
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 5, ease: "linear", repeat: Infinity }}
        />
        {BLIPS.map((b) => (
          <motion.span
            key={b.x + b.y}
            className="absolute size-2 rounded-full bg-accent shadow-[0_0_12px_2px_rgba(20,241,149,0.7)]"
            style={{ left: b.x, top: b.y }}
            animate={reduce ? undefined : { opacity: [0.15, 1, 0.15], scale: [0.8, 1.3, 0.8] }}
            transition={{ duration: 5, repeat: Infinity, delay: b.delay, ease: "easeInOut" }}
          />
        ))}
      </div>
    </section>
  );
}
