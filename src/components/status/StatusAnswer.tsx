"use client";

import { checkedEvery, lastMeaningfulChange } from "@/lib/liveStatus";
import {
  classifyStatus,
  displayName,
  formatResponse,
  formatUptime,
  formatUtc,
  statusSentence,
  type StatusSnapshot,
} from "@/lib/publicMonitors";
import { useLiveStatus } from "./useLiveStatus";

/** The one-word answer. Only a status we have seen gets a yes or a no. */
function shortAnswer(status: string): string {
  const c = classifyStatus(status);
  if (c === "down") return "Yes";
  if (status === "maintenance") return "In maintenance";
  return c === "other" ? "Not confirmed" : "No";
}

/**
 * The crawlable instant answer. This is the single most important block for
 * "is X down" queries: Google's featured snippets, AI Overviews and crawlers
 * that run no JavaScript lift this text, so the current state, when it last
 * changed, uptime % and response time all live here in plain sentences. Times
 * are absolute UTC so the sentence stays true when an LLM quotes it later.
 *
 * Rendered on the server and kept live in the browser (useLiveStatus). The
 * "last checked" time is only printed once the browser has read it: in the
 * static HTML it would be wrong five minutes later.
 */
export function StatusAnswer({ monitor: initial }: { monitor: StatusSnapshot }) {
  const monitor = useLiveStatus(initial);
  const name = displayName(monitor);
  const uptime = formatUptime(monitor.stats.uptime30d);
  const hasUptime = monitor.stats.uptime30d != null;
  const hasResponse = monitor.stats.avgResponseMs != null;
  const every = checkedEvery(monitor.intervalSeconds);

  return (
    <>
    <p className="text-xl leading-relaxed text-foreground/80 sm:text-2xl">
      <strong className="font-semibold text-foreground">
        Is {name} down? {shortAnswer(monitor.status)}
      </strong>
      .{" "}
      {statusSentence(monitor.host, monitor.status, lastMeaningfulChange(monitor))}.{" "}
      Checked {every ?? "around the clock"} by exit1.dev.
      {hasUptime && (
        <>
          {" "}
          It has recorded{" "}
          <strong className="font-semibold text-foreground">{uptime} uptime</strong> over
          the last 30 days
          {hasResponse && (
            <>
              , with an average response time of{" "}
              <strong className="font-semibold text-foreground">
                {formatResponse(monitor.stats.avgResponseMs)}
              </strong>
            </>
          )}
          .
        </>
      )}
      {monitor.source === "vendor_status" && (
        <> Status comes from {monitor.host}&apos;s official status page.</>
      )}
    </p>
    {/* Always there, so the page does not jump when the browser fills it in. */}
    <p className="mt-3 min-h-5 text-sm text-muted-foreground">
      {monitor.lastChecked && `Last checked ${formatUtc(monitor.lastChecked)}`}
    </p>
    </>
  );
}
