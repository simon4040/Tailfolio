"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Info, X } from "lucide-react";
import { dismissToast, getServerToasts, getToasts, subscribeToasts } from "@/lib/toast";

const actionClass = "shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-border active:scale-95";

export function ToastHost() {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getServerToasts);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 480, damping: 34 }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-2.5 rounded-2xl border border-border bg-surface/95 py-2 pl-3.5 pr-2 text-sm shadow-2xl backdrop-blur-xl"
          >
            <span
              className={`grid size-5 shrink-0 place-items-center rounded-full ${
                t.tone === "error" ? "bg-rose-400/15 text-rose-400" : t.tone === "info" ? "bg-border text-muted" : "bg-emerald-400/15 text-emerald-400"
              }`}
            >
              {t.tone === "success" ? <Check className="size-3" strokeWidth={3} /> : <Info className="size-3" />}
            </span>
            <p className="min-w-0 flex-1 text-pretty py-1 leading-snug">{t.message}</p>
            {t.action?.href && (
              <Link href={t.action.href} onClick={() => dismissToast(t.id)} className={actionClass}>
                {t.action.label}
              </Link>
            )}
            {t.action?.onClick && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick?.();
                  dismissToast(t.id);
                }}
                className={actionClass}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-border hover:text-fg">
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
