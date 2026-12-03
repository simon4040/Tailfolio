import { ageInHours, formatCompactUsd } from "@/lib/format";
import type { RadarToken } from "@/lib/types";

/**
 * Plain-language token risk check. Pure functions: the server gathers the signals from CoinGecko /
 * GeckoTerminal data, this module turns them into a verdict a newcomer can read.
 * It never says "safe": the best verdict is "Lower risk".
 */

export type RiskStatus = "good" | "warn" | "bad" | "unknown";
export type RiskLevel = "low" | "medium" | "high" | "unknown";

export interface RiskCheck {
  id: string;
  label: string;
  status: RiskStatus;
  detail: string;
}

export interface RiskReport {
  level: RiskLevel;
  headline: string;
  summary: string;
  /** Every check that could be evaluated (unknown ones are left out) */
  checks: RiskCheck[];
  /** How many signals were available out of the total we look at */
  known: number;
  total: number;
}

export interface RiskInput {
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  poolCreatedAt: string | null;
  buys24h: number | null;
  sells24h: number | null;
  gtScore: number | null;
  gtVerified: boolean | null;
  holdersCount: number | null;
  top10Pct: number | null;
  /** "yes" | "no" | "unknown" as reported by GeckoTerminal */
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isHoneypot: string | null;
  devHoldingPct: number | null;
  isNsfw: boolean | null;
  /** false while a launchpad token is still on its bonding curve */
  launchpadCompleted: boolean | null;
}

const pct = (n: number) => `${n.toFixed(n >= 10 ? 0 : 1)}%`;
const yes = (v: string | null) => v?.toLowerCase() === "yes";
const no = (v: string | null) => v?.toLowerCase() === "no";

function unknown(id: string, label: string): RiskCheck {
  return { id, label, status: "unknown", detail: "Not available for this token." };
}

function checkLiquidity(i: RiskInput): RiskCheck {
  const label = "Liquidity";
  if (i.liquidityUsd == null) return unknown("liquidity", label);
  const amount = formatCompactUsd(i.liquidityUsd);
  if (i.liquidityUsd < 5_000) return { id: "liquidity", label, status: "bad", detail: `Only ${amount} in liquidity. Even a small sale can crash the price, and selling may be hard.` };
  if (i.liquidityUsd < 25_000) return { id: "liquidity", label, status: "warn", detail: `${amount} of liquidity is thin. Larger trades will move the price a lot.` };
  return { id: "liquidity", label, status: "good", detail: `${amount} in liquidity, enough for small trades. Check the size of your trade against it.` };
}

function checkAge(i: RiskInput): RiskCheck {
  const label = "Token age";
  if (!i.poolCreatedAt) return unknown("age", label);
  const h = ageInHours(i.poolCreatedAt);
  if (!Number.isFinite(h) || h < 0) return unknown("age", label);
  if (h < 6) return { id: "age", label, status: "bad", detail: "Trading started a few hours ago. Brand-new tokens are the riskiest and can disappear fast." };
  if (h < 24 * 7) {
    const days = Math.max(1, Math.round(h / 24));
    return { id: "age", label, status: "warn", detail: `Trading for only ${days} ${days === 1 ? "day" : "days"}. It has little history to judge.` };
  }
  const days = Math.round(h / 24);
  return { id: "age", label, status: "good", detail: `Trading for ${days >= 60 ? `${Math.round(days / 30)} months` : `${days} days`}.` };
}

function checkActivity(i: RiskInput): RiskCheck {
  const label = "Trading activity";
  if (i.volume24hUsd == null) return unknown("activity", label);
  if (i.volume24hUsd < 1_000) return { id: "activity", label, status: "warn", detail: `Only ${formatCompactUsd(i.volume24hUsd)} traded in 24h. Few buyers means it can be hard to sell.` };
  if (i.liquidityUsd && i.liquidityUsd > 0 && i.volume24hUsd / i.liquidityUsd > 25) {
    const x = Math.round(i.volume24hUsd / i.liquidityUsd);
    return { id: "activity", label, status: "warn", detail: `24h volume is ${x}x the liquidity. That can mean hype or wash trading, so be careful chasing it.` };
  }
  return { id: "activity", label, status: "good", detail: `${formatCompactUsd(i.volume24hUsd)} traded in 24h, in line with its liquidity.` };
}

function checkFlow(i: RiskInput): RiskCheck {
  const label = "Buyers vs sellers";
  if (i.buys24h == null || i.sells24h == null) return unknown("flow", label);
  const total = i.buys24h + i.sells24h;
  if (total < 20) return unknown("flow", label);
  if (i.sells24h === 0) return { id: "flow", label, status: "bad", detail: "People keep buying but nobody has sold in 24h. That can mean selling is blocked (a honeypot)." };
  const sellShare = (i.sells24h / total) * 100;
  if (sellShare > 75) return { id: "flow", label, status: "warn", detail: `${pct(sellShare)} of trades in 24h were sells. Holders may be heading for the exit.` };
  return { id: "flow", label, status: "good", detail: `Balanced trading: ${pct(100 - sellShare)} buys and ${pct(sellShare)} sells in 24h.` };
}

function checkHolders(i: RiskInput): RiskCheck {
  const label = "Holder concentration";
  if (i.top10Pct == null) return unknown("holders", label);
  const count = i.holdersCount != null ? ` across ${Math.round(i.holdersCount).toLocaleString("en-US")} holders` : "";
  if (i.top10Pct > 70) return { id: "holders", label, status: "bad", detail: `The top 10 wallets hold ${pct(i.top10Pct)} of supply${count}. A few wallets can move the price. This includes pools and exchanges.` };
  if (i.top10Pct > 50) return { id: "holders", label, status: "warn", detail: `The top 10 wallets hold ${pct(i.top10Pct)} of supply${count}. This includes pools and exchanges.` };
  if (i.holdersCount != null && i.holdersCount < 100) return { id: "holders", label, status: "warn", detail: `Only ${Math.round(i.holdersCount)} holders so far.` };
  return { id: "holders", label, status: "good", detail: `The top 10 wallets hold ${pct(i.top10Pct)} of supply${count}.` };
}

function checkCreator(i: RiskInput): RiskCheck {
  const label = "Creator controls";
  const mint = yes(i.mintAuthority);
  const freeze = yes(i.freezeAuthority);
  if (mint && freeze) return { id: "creator", label, status: "warn", detail: "The creator can still mint new tokens and freeze wallets." };
  if (mint) return { id: "creator", label, status: "warn", detail: "The creator can still mint new tokens, which would dilute holders." };
  if (freeze) return { id: "creator", label, status: "warn", detail: "The creator can still freeze wallets, blocking holders from moving tokens." };
  if (no(i.mintAuthority) && no(i.freezeAuthority)) return { id: "creator", label, status: "good", detail: "Minting and freezing are switched off, so supply can't be inflated or wallets frozen." };
  return unknown("creator", label);
}

function checkHoneypot(i: RiskInput): RiskCheck {
  const label = "Honeypot check";
  if (yes(i.isHoneypot)) return { id: "honeypot", label, status: "bad", detail: "Flagged as a honeypot: you may be able to buy but not sell." };
  if (no(i.isHoneypot)) return { id: "honeypot", label, status: "good", detail: "Not flagged as a honeypot." };
  return unknown("honeypot", label);
}

function checkDev(i: RiskInput): RiskCheck {
  const label = "Developer holdings";
  if (i.devHoldingPct == null) return unknown("dev", label);
  if (i.devHoldingPct > 20) return { id: "dev", label, status: "bad", detail: `The developer wallet holds ${pct(i.devHoldingPct)} of supply. A big sale would hit the price hard.` };
  if (i.devHoldingPct > 10) return { id: "dev", label, status: "warn", detail: `The developer wallet holds ${pct(i.devHoldingPct)} of supply.` };
  return { id: "dev", label, status: "good", detail: `The developer wallet holds ${pct(i.devHoldingPct)} of supply.` };
}

function checkScore(i: RiskInput): RiskCheck {
  const label = "GeckoTerminal score";
  if (i.gtScore == null) return unknown("score", label);
  const verified = i.gtVerified ? " The token is also marked verified." : "";
  const base = `Scores ${Math.round(i.gtScore)} out of 100 on liquidity, trading, age, info and holders.`;
  if (i.gtScore >= 70) return { id: "score", label, status: "good", detail: base + verified };
  if (i.gtScore >= 45) return { id: "score", label, status: "warn", detail: base + verified };
  return { id: "score", label, status: "bad", detail: base + verified };
}

function checkLaunchpad(i: RiskInput): RiskCheck {
  const label = "Launchpad status";
  if (i.launchpadCompleted == null) return unknown("launchpad", label);
  if (!i.launchpadCompleted) return { id: "launchpad", label, status: "warn", detail: "Still on a launchpad bonding curve. Prices can swing hard until it graduates to a regular pool." };
  return { id: "launchpad", label, status: "good", detail: "Graduated from its launchpad to a regular trading pool." };
}

function checkContent(i: RiskInput): RiskCheck {
  const label = "Content flag";
  if (i.isNsfw == null) return unknown("content", label);
  if (i.isNsfw) return { id: "content", label, status: "warn", detail: "The name or symbol is flagged as NSFW." };
  return { id: "content", label, status: "good", detail: "No content flags on the name or symbol." };
}

const CRITICAL = new Set(["honeypot", "liquidity", "flow"]);

export function computeRisk(input: RiskInput): RiskReport {
  const all = [
    checkLiquidity(input),
    checkAge(input),
    checkActivity(input),
    checkFlow(input),
    checkHolders(input),
    checkCreator(input),
    checkHoneypot(input),
    checkDev(input),
    checkScore(input),
    checkLaunchpad(input),
    checkContent(input),
  ];
  const checks = all.filter((c) => c.status !== "unknown");
  const points = checks.reduce((s, c) => s + (c.status === "bad" ? 3 : c.status === "warn" ? 1 : 0), 0);
  const critical = checks.some((c) => c.status === "bad" && CRITICAL.has(c.id));

  let level: RiskLevel;
  if (critical || points >= 6) level = "high";
  else if (checks.length < 3) level = "unknown";
  else if (points >= 2) level = "medium";
  else level = "low";

  const concerns = checks.filter((c) => c.status === "bad" || c.status === "warn").sort((a, b) => (a.status === b.status ? 0 : a.status === "bad" ? -1 : 1));
  const names = concerns.slice(0, 3).map((c) => c.label.toLowerCase());

  const headline = level === "low" ? "Lower risk" : level === "medium" ? "Medium risk" : level === "high" ? "High risk" : "Not enough data";
  let summary: string;
  if (level === "unknown") summary = "We couldn't read enough signals for this token to give a fair verdict. Treat it as unverified.";
  else if (concerns.length === 0) summary = "No red flags in the signals we can check. Lower risk is not the same as safe, so never invest more than you can lose.";
  else summary = `${level === "low" ? "Minor flags" : "Main concerns"}: ${names.join(", ")}.${level === "high" ? " Be very careful with this token." : ""}`;

  return { level, headline, summary, checks, known: checks.length, total: all.length };
}

/** Cheap warnings for list cards, using only data a card already has. Shows concerns only, never a green light. */
export function quickFlags(t: Pick<RadarToken, "liquidityUsd" | "volume24h" | "createdAt">): string[] {
  const flags: string[] = [];
  if (t.liquidityUsd > 0 && t.liquidityUsd < 25_000) flags.push("Thin liquidity");
  if (t.createdAt) {
    const h = ageInHours(t.createdAt);
    if (Number.isFinite(h) && h >= 0 && h < 24) flags.push("New pool");
  }
  if (t.liquidityUsd > 0 && t.volume24h / t.liquidityUsd > 25) flags.push("Hype volume");
  return flags.slice(0, 2);
}
