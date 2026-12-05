"use client";

import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";
import { formatPct } from "@/lib/format";

export interface CompareSeries {
  mint: string;
  symbol: string;
  color: string;
  /** t in unix seconds, pct = percent change since the first point in the window */
  points: { t: number; pct: number }[];
}

export type CompareRange = "24h" | "7d" | "30d";

const dateFmt = (t: number, range: CompareRange) =>
  new Date(t * 1000).toLocaleString(undefined, range === "24h" ? { hour: "2-digit", minute: "2-digit" } : { month: "short", day: "numeric" });

export function CompareChart({ series, range }: { series: CompareSeries[]; range: CompareRange }) {
  const rows = useMemo(() => {
    const byTime = new Map<number, Record<string, number>>();
    for (const s of series) {
      for (const p of s.points) {
        const row = byTime.get(p.t) ?? {};
        row[s.mint] = p.pct;
        byTime.set(p.t, row);
      }
    }
    return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([t, v]) => ({ t, ...v }));
  }, [series]);

  if (rows.length < 2) {
    return <div className="grid h-full place-items-center text-sm text-muted">Not enough price history for this range yet.</div>;
  }

  return (
    <div className="h-full w-full text-muted">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="currentColor" strokeOpacity={0.12} strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(t: number) => dateFmt(t, range)}
            tick={{ fill: "currentColor", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={48}
            tickCount={5}
          />
          <YAxis
            width={52}
            tickFormatter={(v: number) => `${v > 0 ? "+" : ""}${v.toFixed(Math.abs(v) >= 100 ? 0 : 1)}%`}
            tick={{ fill: "currentColor", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            domain={["auto", "auto"]}
          />
          <ReferenceLine y={0} stroke="currentColor" strokeOpacity={0.35} />
          <Tooltip content={<CompareTooltip series={series} />} cursor={{ stroke: "currentColor", strokeOpacity: 0.3 }} />
          {series.map((s) => (
            <Line key={s.mint} type="monotone" dataKey={s.mint} stroke={s.color} strokeWidth={2.25} dot={false} connectNulls activeDot={{ r: 4, strokeWidth: 0, fill: s.color }} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function CompareTooltip({ active, payload, label, series }: TooltipProps<number, string> & { series: CompareSeries[] }) {
  if (!active || !payload?.length) return null;
  const items = payload
    .flatMap((p) => {
      const s = series.find((x) => x.mint === p.dataKey);
      return s && typeof p.value === "number" ? [{ s, value: p.value }] : [];
    })
    .sort((a, b) => b.value - a.value);
  return (
    <div className="rounded-xl border border-border bg-surface/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1 text-muted">{typeof label === "number" ? new Date(label * 1000).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}</p>
      {items.map(({ s, value }) => (
        <p key={s.mint} className="flex items-center justify-between gap-6 tabular-nums">
          <span className="flex items-center gap-1.5 text-fg">
            <span className="size-2 rounded-full" style={{ background: s.color }} />
            {s.symbol}
          </span>
          <span className={value >= 0 ? "text-emerald-400" : "text-rose-400"}>{formatPct(value)}</span>
        </p>
      ))}
    </div>
  );
}
