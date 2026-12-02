import { RadarSkeleton } from "@/components/radar/radar-states";

export default function Loading() {
  return (
    <div className="space-y-5">
      <div className="h-[188px] animate-pulse rounded-3xl border border-border bg-surface/70" />
      <div className="h-11 w-72 max-w-full animate-pulse rounded-xl bg-border/50" />
      <RadarSkeleton />
    </div>
  );
}
