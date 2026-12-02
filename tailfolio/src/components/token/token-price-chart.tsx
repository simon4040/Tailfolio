"use client";

import { useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis, type TooltipProps } from "recharts";
import { formatPct, formatTokenPrice } from "@/lib/format";
import type { TokenDetail } from "@/lib/types";

type Range = 7 | 30;
const RANGES: Range[] = [7, 30];

export function TokenPriceChart({ charts }: { charts: TokenDetail["charts"] }) {
  const [range, setRange] = useState<Range>(7);
  const points = charts[range];

  const first = points[0];
  const last = points[points.length - 1];
  const changePct = first && last && points.length > 1 && first.v > 0 ? (last.v / first.v - 1) * 100 : null;
  const up = (changePct ?? 0) >= 0;
  const color = up ? "#34d399" : "#fb7185";

  return (
    <section className="rounded-3xl border border-border bg-surface/80 p-4 backdrop-blur sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {changePct != null ? (
            <>
              <span className={`font-medium tabular-nums ${up ? "text-emerald-400" : "text-rose-400"}`}>{formatPct(changePct)}</span> past {range} days
            </>
          ) : (
            `Past ${range} days`
          )}
        </p>
        <div className="flex rounded-lg border border-border p-0.5 text-xs" role="tablist" aria-label="Chart range">
          {RANGES.map((r) => (
            <button
              key={r}
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={`min-h-8 rounded-md px-3 transition-colors ${range === r ? "bg-border text-fg" : "text-muted hover:text-fg"}`}
            >
              {r}D
            </button>
          ))}
        </div>
      </div>

      <div className="h-48 sm:h-64">
        {points.length < 2 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted">Price history isn’t available for this token yet.</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 6, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="token-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "currentColor", strokeOpacity: 0.15 }} />
              <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill="url(#token-fill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  const point = payload?.[0]?.payload as { t: number; v: number } | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-lg">
      <p className="font-medium tabular-nums">{formatTokenPrice(point.v)}</p>
      <p className="text-muted">{new Date(point.t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric" })}</p>
    </div>
  );
}
