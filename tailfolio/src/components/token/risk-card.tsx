"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ChevronDown, CircleHelp, ShieldAlert, ShieldCheck, ShieldQuestion, X } from "lucide-react";
import type { RiskCheck, RiskLevel, RiskReport, RiskStatus } from "@/lib/risk";
import { useApi } from "@/lib/use-api";

const LEVELS: { level: Exclude<RiskLevel, "unknown">; label: string }[] = [
  { level: "low", label: "Lower" },
  { level: "medium", label: "Medium" },
  { level: "high", label: "High" },
];

const TONE: Record<RiskLevel, { text: string; bg: string; border: string; bar: string }> = {
  low: { text: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/25", bar: "bg-emerald-400" },
  medium: { text: "text-amber-300", bg: "bg-amber-300/10", border: "border-amber-300/25", bar: "bg-amber-300" },
  high: { text: "text-rose-400", bg: "bg-rose-400/10", border: "border-rose-400/25", bar: "bg-rose-400" },
  unknown: { text: "text-muted", bg: "bg-border/60", border: "border-border", bar: "bg-muted" },
};

const STATUS_ICON: Record<RiskStatus, { icon: typeof Check; className: string }> = {
  good: { icon: Check, className: "bg-emerald-400/15 text-emerald-400" },
  warn: { icon: AlertTriangle, className: "bg-amber-300/15 text-amber-300" },
  bad: { icon: X, className: "bg-rose-400/15 text-rose-400" },
  unknown: { icon: CircleHelp, className: "bg-border text-muted" },
};

const HeadlineIcon = ({ level, className }: { level: RiskLevel; className: string }) =>
  level === "low" ? <ShieldCheck className={className} /> : level === "unknown" ? <ShieldQuestion className={className} /> : <ShieldAlert className={className} />;

function CheckRow({ check }: { check: RiskCheck }) {
  const { icon: Icon, className } = STATUS_ICON[check.status];
  return (
    <motion.li layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-3 rounded-2xl border border-border bg-bg/30 p-3">
      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${className}`}>
        <Icon className="size-3.5" strokeWidth={2.5} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium leading-tight">{check.label}</p>
        <p className="mt-1 text-pretty text-xs leading-relaxed text-muted">{check.detail}</p>
      </div>
    </motion.li>
  );
}

export function RiskCard({ mint }: { mint: string }) {
  const { data, error, fetching, refresh } = useApi<{ report: RiskReport }>(`/api/risk?mint=${mint}`);
  const [open, setOpen] = useState(false);
  const report = data?.report;

  if (!report) {
    return (
      <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5" aria-busy={!error}>
        {error ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">We couldn’t run the risk check right now.</p>
            <button onClick={() => void refresh()} className="min-h-10 shrink-0 rounded-lg border border-border px-3 text-xs font-medium transition hover:bg-border active:scale-95">
              {fetching ? "Retrying…" : "Retry"}
            </button>
          </div>
        ) : (
          <div className="flex animate-pulse items-center gap-3">
            <div className="size-11 rounded-2xl bg-border" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-32 rounded bg-border" />
              <div className="h-3 w-3/4 max-w-sm rounded bg-border" />
            </div>
          </div>
        )}
      </section>
    );
  }

  const tone = TONE[report.level];
  const concerns = report.checks.filter((c) => c.status === "bad" || c.status === "warn");
  const shown = open ? report.checks : concerns.slice(0, 3);
  const hiddenCount = report.checks.length - shown.length;

  return (
    <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
      <div className="flex items-start gap-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-2xl border ${tone.border} ${tone.bg}`}>
          <HeadlineIcon level={report.level} className={`size-5 ${tone.text}`} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] uppercase tracking-wider text-muted">Risk check</p>
          <h2 className={`text-lg font-semibold leading-tight ${tone.text}`}>{report.headline}</h2>
          <p className="mt-1 text-pretty text-sm text-muted">{report.summary}</p>
        </div>
      </div>

      {report.level !== "unknown" && (
        <div className="mt-4" aria-hidden>
          <div className="grid grid-cols-3 gap-1.5">
            {LEVELS.map((l) => (
              <div key={l.level} className={`h-1.5 rounded-full transition-colors ${l.level === report.level ? TONE[l.level].bar : "bg-border"}`} />
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-3 text-[10px] uppercase tracking-wider text-muted">
            {LEVELS.map((l, i) => (
              <span key={l.level} className={`${i === 1 ? "text-center" : i === 2 ? "text-right" : ""} ${l.level === report.level ? "text-fg" : ""}`}>
                {l.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {shown.length > 0 && (
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {shown.map((c) => (
              <CheckRow key={c.id} check={c} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {(hiddenCount > 0 || open) && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg pr-2 text-sm font-medium transition hover:text-fg active:scale-95"
          >
            <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
            {open ? "Show fewer checks" : `See all ${report.checks.length} checks`}
          </button>
        )}
        <p className="text-xs text-muted tabular-nums">
          {report.known} of {report.total} signals available
        </p>
      </div>
      <p className="mt-1 text-pretty text-xs leading-relaxed text-muted">
        Based on public onchain data. It can’t catch every scam, and a lower risk read is not a safe one. Not financial advice.
      </p>
    </section>
  );
}
