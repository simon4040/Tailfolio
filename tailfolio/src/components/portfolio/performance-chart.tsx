"use client";

import { useEffect, useRef, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis, type TooltipProps } from "recharts";
import { formatPct, formatUsd } from "@/lib/format";
import type { PortfolioHistory } from "@/lib/types";

type Range = 7 | 30;
const RANGES: Range[] = [7, 30];

export function PerformanceChart({ address }: { address: string }) {
  const [range, setRange] = useState<Range>(7);
  const [data, setData] = useState<PortfolioHistory | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const cache = useRef(new Map<string, PortfolioHistory>());

  useEffect(() => {
    const key = `${address}:${range}`;
    const hit = cache.current.get(key);
    if (hit && attempt === 0) {
      setData(hit);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setData(null);
    setFailed(false);
    fetch(`/api/portfolio/history?address=${address}&days=${range}`)
      .then(async (res) => {
        if (!res.ok) throw new Error();
        return (await res.json()) as PortfolioHistory;
      })
      .then((json) => {
        if (cancelled) return;
        cache.current.set(key, json);
        setData(json);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [address, range, attempt]);

  const up = (data?.changePct ?? 0) >= 0;
  const color = up ? "#34d399" : "#fb7185";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs text-muted">
          {data ? (
            <>
              <span className={up ? "text-emerald-400" : "text-rose-400"}>{formatPct(data.changePct)}</span> past {range} days
            </>
          ) : (
            `Past ${range} days`
          )}
        </p>
        <div className="flex rounded-lg border border-border p-0.5 text-xs">
          {RANGES.map((r) => (
            <button key={r} onClick={() => setRange(r)} className={`rounded-md px-2.5 py-0.5 transition-colors ${range === r ? "bg-border text-fg" : "text-muted hover:text-fg"}`}>
              {r}D
            </button>
          ))}
        </div>
      </div>

      <div className="h-24">
        {failed ? (
          <div className="flex h-full items-center justify-center gap-2 text-xs text-muted">
            History unavailable
            <button onClick={() => setAttempt((a) => a + 1)} className="text-fg underline-offset-4 hover:underline">Retry</button>
          </div>
        ) : !data ? (
          <div className="h-full animate-pulse rounded-xl bg-border/60" />
        ) : data.points.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-muted">Not enough data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.points} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="perf-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Tooltip content={<ChartTooltip />} cursor={{ stroke: "currentColor", strokeOpacity: 0.15 }} />
              <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill="url(#perf-fill)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {data && data.points.length > 0 && data.coveragePct < 95 && (
        <p className="mt-1.5 text-[10px] text-muted">Based on current holdings · {data.coveragePct}% of value has price history</p>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  const point = payload?.[0]?.payload as { t: number; v: number } | undefined;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs shadow-lg">
      <p className="font-medium tabular-nums">{formatUsd(point.v)}</p>
      <p className="text-muted">{new Date(point.t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric" })}</p>
    </div>
  );
}
