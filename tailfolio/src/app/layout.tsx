import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/components/providers";
import { BottomTabs, TopNav } from "@/components/nav";
import { AssistantFab } from "@/components/assistant/assistant-fab";
import { AlertsWatcher } from "@/components/alerts/alerts-watcher";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Tailfolio — Your Solana portfolio, powered by the long tail",
  description: "Real-time Solana portfolio tracking and long-tail token discovery, powered by CoinGecko.",
};

export const viewport: Viewport = { themeColor: "#08080a", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-dvh antialiased">
        <Providers>
          <div className="ambient min-h-dvh">
            <TopNav />
            <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:pb-12 md:pt-10">{children}</main>
            <footer className="mx-auto hidden max-w-5xl px-4 pb-8 text-xs text-muted md:block">
              Powered by CoinGecko
            </footer>
          </div>
          <BottomTabs />
          <AssistantFab />
          <AlertsWatcher />
        </Providers>
      </body>
    </html>
  );
}
