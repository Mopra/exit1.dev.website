"use client";

import { formatUtc, statusPresentation, statusSince, type StatusSnapshot } from "@/lib/publicMonitors";
import { useLiveStatus } from "./useLiveStatus";

const dotTone: Record<"up" | "down" | "muted", string> = {
  up: "bg-emerald-500",
  down: "bg-red-500",
  muted: "bg-foreground/30",
};

/** The status line above the H1. Server rendered, then refreshed once on load (useLiveStatus). */
export function StatusBadge({ monitor: initial }: { monitor: StatusSnapshot }) {
  const monitor = useLiveStatus(initial);
  const { label, tone } = statusPresentation(monitor.status);
  const since = statusSince(monitor);

  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span className={`inline-block h-2.5 w-2.5 rounded-full ${dotTone[tone]}`} />
      <span className="text-sm font-medium text-foreground/80">{label}</span>
      <span className="text-sm text-muted-foreground">
        {since ? <>· since {formatUtc(since)}</> : "· monitored around the clock"}
      </span>
    </div>
  );
}
