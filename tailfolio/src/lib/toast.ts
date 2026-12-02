"use client";

/** Minimal toast store (no provider needed): call `toast()` from anywhere in client code. */
export interface ToastAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
  action?: ToastAction;
}

const MAX_VISIBLE = 3;
let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

export function toast(message: string, opts: { tone?: ToastItem["tone"]; action?: ToastAction; durationMs?: number } = {}) {
  const id = ++seq;
  items = [...items, { id, message, tone: opts.tone ?? "success", action: opts.action }].slice(-MAX_VISIBLE);
  emit();
  // Toasts with an action stay a little longer so there is time to tap it.
  setTimeout(() => dismissToast(id), opts.durationMs ?? (opts.action ? 5500 : 3000));
  return id;
}

export const subscribeToasts = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const getToasts = () => items;
const NO_TOASTS: ToastItem[] = [];
export const getServerToasts = (): ToastItem[] => NO_TOASTS;
