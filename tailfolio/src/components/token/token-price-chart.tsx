"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";
import { formatPct, formatTokenPrice } from "@/lib/format";
import type { TokenDetail } from "@/lib/types";

type Range = 7 | 30;
const RANGES: Range[] = [7, 30];
const UP = "#34d399";
const DOWN = "#fb7185";

const formatTick = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function TokenPriceChart({ charts }: { charts: TokenDetail["charts"] }) {
  const [range, setRange] = useState<Range>(7);
  const points = charts[range];

  const { start, changePct, low, high } = useMemo(() => {
    const first = points[0];
    const last = points[points.length - 1];
    const values = points.map((p) => p.v);
    return {
      start: first?.v,
      changePct: first && last && points.length > 1 && first.v > 0 ? (last.v / first.v - 1) * 100 : null,
      low: values.length ? Math.min(...values) : null,
      high: values.length ? Math.max(...values) : null,
    };
  }, [points]);

  const up = (changePct ?? 0) >= 0;
  const color = up ? UP : DOWN;

  return (
    <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-muted">Price, past {range} days</p>
          <p className={`mt-0.5 text-lg font-semibold tabular-nums ${changePct == null ? "text-muted" : up ? "text-emerald-400" : "text-rose-400"}`}>
            {changePct == null ? "N/A" : formatPct(changePct)}
          </p>
        </div>

        {/* Segmented control: 44px tall touch targets on mobile */}
        <div className="flex shrink-0 rounded-xl border border-border bg-bg/40 p-1" role="tablist" aria-label="Chart range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={`h-9 min-w-14 rounded-lg px-4 text-sm font-medium transition-colors sm:h-8 sm:min-w-12 sm:px-3 ${
                range === r ? "bg-fg text-bg shadow-sm" : "text-muted hover:text-fg"
              }`}
            >
              {r}D
            </button>
          ))}
        </div>
      </div>

      <div className="h-52 text-muted sm:h-72">
        {points.length < 2 ? (
          <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-border px-6 text-center text-sm">
            Price history isn’t available for this token yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <defs>
                <linearGradient id={`token-fill-${up ? "up" : "down"}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.1} strokeDasharray="3 5" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={formatTick}
                tickCount={4}
                minTickGap={48}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "currentColor", fontSize: 11 }}
                padding={{ left: 4, right: 4 }}
              />
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Tooltip content={<ChartTooltip start={start} />} cursor={{ stroke: color, strokeOpacity: 0.35, strokeDasharray: "3 3" }} />
              <Area
                type="monotone"
                dataKey="v"
                stroke={color}
                strokeWidth={2}
                fill={`url(#token-fill-${up ? "up" : "down"})`}
                isAnimationActive={false}
                activeDot={{ r: 4, fill: color, stroke: "transparent" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {low != null && high != null && points.length >= 2 && (
        <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
          <div>
            <dt className="text-xs text-muted">{range}D low</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{formatTokenPrice(low)}</dd>
          </div>
          <div className="text-right">
            <dt className="text-xs text-muted">{range}D high</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{formatTokenPrice(high)}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}

function ChartTooltip({ active, payload, start }: TooltipProps<number, string> & { start: number | undefined }) {
  const point = payload?.[0]?.payload as { t: number; v: number } | undefined;
  if (!active || !point) return null;
  const delta = start && start > 0 ? (point.v / start - 1) * 100 : null;
  return (
    <div className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-fg shadow-xl">
      <p className="text-sm font-semibold tabular-nums">{formatTokenPrice(point.v)}</p>
      {delta != null && <p className={`tabular-nums ${delta >= 0 ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(delta)} vs start</p>}
      <p className="mt-0.5 text-muted">{new Date(point.t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
    </div>
  );
}
