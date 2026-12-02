"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { formatCompactUsd, formatPct, formatTokenPrice } from "@/lib/format";
import type { Candle } from "@/lib/types";

const UP = "#34d399";
const DOWN = "#fb7185";
const TEXT = "#8b8b95";

interface Props {
  candles: Candle[];
  type: "candles" | "line";
  volume: boolean;
  /** Changes when pool or timeframe changes; resets the viewport */
  resetKey: string;
  /** Called when the user scrolls near the oldest loaded candle */
  onNeedOlder: () => void;
}

const priceDecimals = (p: number) => (p >= 1 ? 2 : p >= 0.01 ? 4 : Math.min(12, 3 - Math.floor(Math.log10(Math.max(p, 1e-12)))));

export function CandleChart({ candles, type, volume, resetKey, onNeedOlder }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainRef = useRef<ISeriesApi<"Candlestick" | "Area"> | null>(null);
  const volRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const byTimeRef = useRef(new Map<number, Candle>());
  const lastKeyRef = useRef<string | null>(null);
  const firstTimeRef = useRef<number | null>(null);
  const needOlderRef = useRef(onNeedOlder);
  const [hover, setHover] = useState<Candle | null>(null);

  useEffect(() => {
    needOlderRef.current = onNeedOlder;
  }, [onNeedOlder]);

  // Create the chart once.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const chart = createChart(host, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: TEXT, fontSize: 11, fontFamily: getComputedStyle(document.body).fontFamily },
      grid: { vertLines: { color: "rgba(255,255,255,0.035)" }, horzLines: { color: "rgba(255,255,255,0.05)" } },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.28)", labelBackgroundColor: "#26262e" },
        horzLine: { color: "rgba(255,255,255,0.28)", labelBackgroundColor: "#26262e" },
      },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: 0.04 } },
      timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 4, minBarSpacing: 2 },
      localization: { priceFormatter: (p: number) => formatTokenPrice(p) },
    });
    chartRef.current = chart;

    chart.subscribeCrosshairMove((param) => {
      const t = typeof param.time === "number" ? param.time : null;
      setHover((prev) => {
        const next = t == null ? null : (byTimeRef.current.get(t) ?? null);
        return prev === next ? prev : next;
      });
    });
    chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
      if (range && range.from < 12) needOlderRef.current();
    });

    return () => {
      chart.remove();
      chartRef.current = null;
      mainRef.current = null;
      volRef.current = null;
    };
  }, []);

  // (Re)create series when the chart style or volume toggle changes.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    if (mainRef.current) chart.removeSeries(mainRef.current);
    if (volRef.current) chart.removeSeries(volRef.current);
    volRef.current = null;

    if (volume) {
      volRef.current = chart.addSeries(HistogramSeries, {
        priceScaleId: "vol",
        priceFormat: { type: "volume" },
        lastValueVisible: false,
        priceLineVisible: false,
      });
      chart.priceScale("vol").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    }
    mainRef.current =
      type === "candles"
        ? chart.addSeries(CandlestickSeries, {
            upColor: UP,
            downColor: DOWN,
            borderUpColor: UP,
            borderDownColor: DOWN,
            wickUpColor: UP,
            wickDownColor: DOWN,
          })
        : chart.addSeries(AreaSeries, {
            lineColor: "#8fb4ff",
            topColor: "rgba(143,180,255,0.28)",
            bottomColor: "rgba(143,180,255,0)",
            lineWidth: 2,
          });
    lastKeyRef.current = null; // force viewport reset after a style switch
  }, [type, volume]);

  // Push data. Keeps the viewport stable for live updates and when older history is prepended.
  useEffect(() => {
    const chart = chartRef.current;
    const main = mainRef.current;
    if (!chart || !main) return;
    const ts = chart.timeScale();
    const prevRange = ts.getVisibleRange();
    const prependedOlder = firstTimeRef.current != null && candles[0] && candles[0].t < firstTimeRef.current;

    byTimeRef.current = new Map(candles.map((c) => [c.t, c]));
    firstTimeRef.current = candles[0]?.t ?? null;

    const last = candles[candles.length - 1];
    if (last) {
      const decimals = priceDecimals(last.c);
      main.applyOptions({ priceFormat: { type: "custom", minMove: 10 ** -decimals, formatter: (p: number) => formatTokenPrice(p) } });
    }

    if (type === "candles") {
      (main as ISeriesApi<"Candlestick">).setData(
        candles.map((c) => ({ time: c.t as UTCTimestamp, open: c.o, high: c.h, low: c.l, close: c.c })),
      );
    } else {
      (main as ISeriesApi<"Area">).setData(candles.map((c) => ({ time: c.t as UTCTimestamp, value: c.c })));
    }
    volRef.current?.setData(
      candles.map((c) => ({ time: c.t as UTCTimestamp, value: c.v, color: c.c >= c.o ? "rgba(52,211,153,0.32)" : "rgba(251,113,133,0.32)" })),
    );

    if (candles.length === 0) return;
    if (lastKeyRef.current !== resetKey) {
      lastKeyRef.current = resetKey;
      ts.setVisibleLogicalRange({ from: Math.max(0, candles.length - 90), to: candles.length + 4 });
    } else if (prependedOlder && prevRange) {
      ts.setVisibleRange(prevRange);
    }
  }, [candles, type, volume, resetKey]);

  const shown = hover ?? candles[candles.length - 1] ?? null;
  const legend = useMemo(() => {
    if (!shown) return null;
    const change = shown.o > 0 ? (shown.c / shown.o - 1) * 100 : null;
    return { ...shown, change };
  }, [shown]);

  return (
    <div className="relative h-full w-full">
      <div ref={hostRef} className="absolute inset-0" />
      {legend && (
        <div className="pointer-events-none absolute left-2 top-1.5 z-10 flex max-w-[calc(100%-4.5rem)] flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums text-muted">
          <span className="hidden sm:inline">
            O <b className="font-medium text-fg">{formatTokenPrice(legend.o)}</b>
          </span>
          <span className="hidden sm:inline">
            H <b className="font-medium text-fg">{formatTokenPrice(legend.h)}</b>
          </span>
          <span className="hidden sm:inline">
            L <b className="font-medium text-fg">{formatTokenPrice(legend.l)}</b>
          </span>
          <span>
            C <b className="font-medium text-fg">{formatTokenPrice(legend.c)}</b>
          </span>
          {legend.change != null && <span className={legend.change >= 0 ? "text-emerald-400" : "text-rose-400"}>{formatPct(legend.change)}</span>}
          <span>
            Vol <b className="font-medium text-fg">{formatCompactUsd(legend.v)}</b>
          </span>
        </div>
      )}
    </div>
  );
}
