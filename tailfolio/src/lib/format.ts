const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdCompact = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 });

export function formatUsd(n: number): string {
  if (n !== 0 && Math.abs(n) < 0.01) return "<$0.01";
  return usd.format(n);
}

export function formatPrice(n: number): string {
  if (n >= 1) return usd.format(n);
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toPrecision(3)}`;
}

export const formatCompactUsd = (n: number) => usdCompact.format(n);

export function formatAmount(n: number): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: n < 1 ? 6 : 2 }).format(n);
}

export function formatPct(n: number): string {
  return `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
}

/** Price formatter that stays readable for sub-cent long-tail tokens. */
export function formatTokenPrice(n: number): string {
  if (n >= 1) return usd.format(n);
  if (n >= 0.01) return `$${n.toFixed(4)}`;
  if (n <= 0) return "$0";
  const decimals = Math.min(12, 3 - Math.floor(Math.log10(n)));
  return `$${n.toFixed(decimals)}`;
}

export function formatCompactOrDash(n: number | null | undefined): string {
  return n == null || n <= 0 ? "N/A" : usdCompact.format(n);
}

export function ageInHours(iso: string): number {
  return (Date.now() - Date.parse(iso)) / 36e5;
}

export function formatAge(iso: string | null): string {
  if (!iso) return "N/A";
  const h = ageInHours(iso);
  if (!Number.isFinite(h) || h < 0) return "N/A";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  if (h < 48) return `${Math.round(h)}h`;
  const d = h / 24;
  if (d < 60) return `${Math.round(d)}d`;
  return `${Math.round(d / 30)}mo`;
}

const numberCompact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

/** Compact plain number (supply, counts): 1.2B, 48.5M. */
export function formatCompactNumber(n: number | null | undefined): string {
  return n == null || !Number.isFinite(n) || n <= 0 ? "N/A" : numberCompact.format(n);
}

export const shortAddress = (a: string) => (a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);

/** 24h wall-clock time in the viewer's timezone, e.g. 14:03:09. */
export const formatClock = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour12: false });
