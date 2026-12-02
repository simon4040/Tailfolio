"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Radar, Star, Wallet } from "lucide-react";
import { motion } from "framer-motion";
import { WalletButton } from "./wallet-button";

const TABS = [
  { href: "/", label: "Portfolio", icon: Wallet },
  { href: "/radar", label: "Radar", icon: Radar },
  { href: "/watchlist", label: "Watchlist", icon: Star },
  { href: "/assistant", label: "AI", icon: Bot },
] as const;

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function TopNav() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-[#9945ff] to-[#14f195] text-xs font-bold text-black">
            T
          </span>
          Tailfolio
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {TABS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`relative rounded-lg px-3 py-1.5 text-sm transition-colors ${
                isActive(path, href) ? "text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {isActive(path, href) && (
                <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-border" transition={{ type: "spring", duration: 0.4 }} />
              )}
              <span className="relative">{label}</span>
            </Link>
          ))}
        </nav>
        <WalletButton />
      </div>
    </header>
  );
}

export function BottomTabs() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-bg/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} className={`flex flex-col items-center gap-1 py-3 text-[11px] ${active ? "text-fg" : "text-muted"}`}>
                <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
