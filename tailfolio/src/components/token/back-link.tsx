"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { hasInAppHistory } from "@/lib/nav-history";

/**
 * Goes back to wherever the visitor came from (Radar with its scroll position, Watchlist, Portfolio).
 * When the page was opened directly, it falls back to a sensible destination instead of leaving the app.
 */
export function BackLink({ fallback = "/radar", className = "" }: { fallback?: string; className?: string }) {
  const router = useRouter();
  return (
    <Link
      href={fallback}
      onClick={(e) => {
        if (hasInAppHistory()) {
          e.preventDefault();
          router.back();
        }
      }}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-surface/70 pl-3 pr-4 text-sm font-medium backdrop-blur transition hover:bg-border active:scale-95 ${className}`}
    >
      <ArrowLeft className="size-4" /> Back
    </Link>
  );
}
