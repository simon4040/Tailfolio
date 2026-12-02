"use client";

import dynamic from "next/dynamic";

// Wallet UI depends on browser state; render client-side only to avoid hydration mismatches.
export const WalletButton = dynamic(
  async () => (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false, loading: () => <div className="h-10 w-36 animate-pulse rounded-xl bg-border" /> },
);
