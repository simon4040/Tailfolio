import type { Metadata } from "next";
import { ChatPanel } from "@/components/assistant/chat-panel";

export const metadata: Metadata = { title: "AI Assistant — Tailfolio" };

export default function AssistantPage() {
  return (
    <div className="mx-auto h-[calc(100dvh-12rem)] min-h-[440px] max-w-2xl overflow-hidden rounded-3xl border border-border bg-surface/80 backdrop-blur md:h-[calc(100dvh-10rem)]">
      <ChatPanel />
    </div>
  );
}
