"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { motion } from "framer-motion";
import { ArrowUp, RotateCcw, Sparkles, X, Zap } from "lucide-react";
import { useAssistant, type ChatMessage } from "./assistant-provider";

const SUGGESTIONS = [
  "What’s performing best in my portfolio?",
  "Show trending long-tail tokens under $5M market cap",
  "Compare SOL with BONK",
  "Which new pools already have real liquidity?",
];

const TOOL_LABELS: Record<string, string> = {
  get_portfolio: "Your portfolio",
  get_radar: "Radar",
  search_token: "Token search",
  get_market_coins: "Market data",
};

/** Tiny renderer for the subset of markdown the assistant is asked to use: paragraphs, "- " bullets, **bold**. */
function RichText({ text }: { text: string }) {
  const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>,
    );

  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length === 0) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="space-y-1.5 pl-4">
        {bullets.map((b, i) => (
          <li key={i} className="list-disc marker:text-muted">{inline(b)}</li>
        ))}
      </ul>,
    );
    bullets = [];
  };

  for (const line of text.split("\n")) {
    const m = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (m) bullets.push(m[1] ?? "");
    else {
      flush();
      if (line.trim()) blocks.push(<p key={`p-${blocks.length}`}>{inline(line)}</p>);
    }
  }
  flush();
  return <div className="space-y-2.5">{blocks}</div>;
}

function Bubble({ m }: { m: ChatMessage }) {
  if (m.role === "user") {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-fg px-4 py-2.5 text-sm text-bg">{m.content}</p>
      </motion.div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#9945ff] to-[#14f195]">
        <Sparkles className="size-3.5 text-black" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="text-sm leading-relaxed"><RichText text={m.content} /></div>
        {m.tools && m.tools.length > 0 && (
          <p className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
            <Zap className="size-3 text-accent" />
            Live data: {m.tools.map((t) => TOOL_LABELS[t] ?? t).join(" · ")}
          </p>
        )}
      </div>
    </motion.div>
  );
}

function Typing() {
  return (
    <div className="flex items-center gap-2.5" aria-label="Assistant is thinking">
      <span className="grid size-7 place-items-center rounded-full bg-border"><Sparkles className="size-3.5 text-muted" /></span>
      <div className="flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="size-1.5 rounded-full bg-muted" animate={{ opacity: [0.25, 1, 0.25] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
        ))}
      </div>
    </div>
  );
}

export function ChatPanel({ onClose }: { onClose?: () => void }) {
  const { messages, loading, error, send, retry, reset } = useAssistant();
  const { publicKey } = useWallet();
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, error]);

  const submit = () => {
    if (!draft.trim() || loading) return;
    void send(draft);
    setDraft("");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-[#9945ff] to-[#14f195]"><Sparkles className="size-4 text-black" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-tight">Tailfolio AI</p>
          <p className="truncate text-xs text-muted">{publicKey ? "Wallet connected · live CoinGecko data" : "Connect a wallet to ask about your portfolio"}</p>
        </div>
        {messages.length > 0 && (
          <button onClick={reset} aria-label="New chat" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-border hover:text-fg"><RotateCcw className="size-4" /></button>
        )}
        {onClose && (
          <button onClick={onClose} aria-label="Close assistant" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-border hover:text-fg"><X className="size-4" /></button>
        )}
      </header>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5">
        {messages.length === 0 && (
          <div className="space-y-5 py-4">
            <div>
              <p className="text-lg font-medium">Ask anything about Solana tokens</p>
              <p className="mt-1 text-sm text-muted">I use live CoinGecko data for your portfolio, the long tail and token comparisons.</p>
            </div>
            <div className="flex flex-col gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => void send(s)} className="rounded-2xl border border-border px-4 py-3 text-left text-sm transition-colors hover:bg-border">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => <Bubble key={m.id} m={m} />)}
        {loading && <Typing />}
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-400/20 bg-rose-400/5 px-4 py-3 text-sm">
            <span className="text-rose-300">{error}</span>
            <button onClick={retry} className="shrink-0 text-xs font-medium hover:underline">Retry</button>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="flex items-center gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about your portfolio or the long tail…"
          maxLength={500}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-transparent px-4 text-sm outline-none placeholder:text-muted focus:border-fg/30"
        />
        <button type="submit" disabled={!draft.trim() || loading} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-xl bg-fg text-bg transition-opacity disabled:opacity-30">
          <ArrowUp className="size-5" />
        </button>
      </form>
      <p className="px-4 pb-2 text-center text-[10px] text-muted">AI can make mistakes. Not financial advice.</p>
    </div>
  );
}
