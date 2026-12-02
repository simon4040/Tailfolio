"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BarChart3, Flame, Sparkles } from "lucide-react";
import type { Feed } from "@/lib/types";

const TABS: { id: Feed; label: string; icon: typeof Flame }[] = [
  { id: "trending", label: "Trending", icon: Flame },
  { id: "new", label: "New pools", icon: Sparkles },
  { id: "volume", label: "Top volume", icon: BarChart3 },
];

export function FeedTabs({ active }: { active: Feed }) {
  return (
    <div role="tablist" className="inline-flex rounded-2xl border border-border bg-surface/70 p-1 backdrop-blur">
      {TABS.map(({ id, label, icon: Icon }) => (
        <Link
          key={id}
          href={id === "trending" ? "/radar" : `/radar?feed=${id}`}
          scroll={false}
          role="tab"
          aria-selected={active === id}
          className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm transition-colors ${active === id ? "text-fg" : "text-muted hover:text-fg"}`}
        >
          {active === id && <motion.span layoutId="feed-pill" className="absolute inset-0 rounded-xl bg-border" transition={{ type: "spring", duration: 0.4 }} />}
          <Icon className="relative size-4" />
          <span className="relative">{label}</span>
        </Link>
      ))}
    </div>
  );
}
