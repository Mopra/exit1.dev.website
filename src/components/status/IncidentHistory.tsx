import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { InsetCard } from "@/components/InsetCard";
import {
  displayName,
  downtimeOnDay,
  formatDateUTC,
  formatDuration,
  formatUptime,
  incidentRange,
  outagePath,
  recentOutages,
  unlistedNote,
  type MonitorPage,
  type OutageRow,
} from "@/lib/publicMonitors";

const MAX_LISTED = 20;

/**
 * Textual, dated outage history. This is unique, crawlable, *fresh* content
 * that targets "when was X down", "X outage history" and "X downtime", and it
 * de-templatizes pages that would otherwise differ only by their charts.
 *
 * recentOutages decides what counts as recent, for this list and for buildFaqs.
 * Older outages are listed apart. A day with exact times links to
 * /status/<slug>/outages/<day>.
 */
export function IncidentHistory({ monitor }: { monitor: MonitorPage }) {
  const name = displayName(monitor);
  const { windowDays, recent, earlier } = recentOutages(monitor);
  // The status is live, this list is not. Never say "no outages" during or right after one.
  const unlisted = unlistedNote(monitor, name);

  return (
    <div>
      {recent.length > 0 ? (
        <>
          <p className="mb-5 text-sm text-foreground/80">
            exit1.dev detected downtime on{" "}
            <strong className="font-semibold text-foreground">
              {recent.length} {recent.length === 1 ? "day" : "days"}
            </strong>{" "}
            in the last {windowDays} days. The most recent was{" "}
            <strong className="font-semibold text-foreground">
              <DayText slug={monitor.slug} row={recent[0]} className="hover:text-foreground/80 transition-colors" />
            </strong>
            .
          </p>
          {unlisted && <p className="mb-5 text-sm text-foreground/80">{unlisted}</p>}
          <OutageList slug={monitor.slug} rows={recent} />
        </>
      ) : unlisted ? (
        <InsetCard className="p-5 sm:p-6">
          <p className="text-sm text-foreground/80">{unlisted}</p>
        </InsetCard>
      ) : (
        <InsetCard className="flex items-center gap-3 p-5 sm:p-6">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
          <p className="text-sm text-foreground/80">
            No outages have been detected for {name} in the last {windowDays} days.
          </p>
        </InsetCard>
      )}

      {earlier.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-4 text-sm font-semibold">Earlier outages</h3>
          <OutageList slug={monitor.slug} rows={earlier} />
        </div>
      )}
    </div>
  );
}

function DayText({ slug, row, className }: { slug: string; row: OutageRow; className: string }) {
  if (!row.key) return <>{formatDateUTC(row.day)}</>;
  return (
    <Link href={outagePath(slug, row.key)} className={`cursor-pointer underline underline-offset-2 ${className}`}>
      {formatDateUTC(row.day)}
    </Link>
  );
}

function OutageList({ slug, rows }: { slug: string; rows: OutageRow[] }) {
  return (
    <InsetCard className="p-5 sm:p-6">
      <ul className="space-y-3">
        {rows.slice(0, MAX_LISTED).map((r) => (
          <li key={r.day} className="text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="flex items-center gap-2.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
                <span className="font-medium text-foreground">
                  <DayText
                    slug={slug}
                    row={r}
                    className="decoration-foreground/30 hover:decoration-foreground transition-colors"
                  />
                </span>
                <span className="text-muted-foreground">
                  {r.incidents.some((i) => i.ongoing)
                    ? "down, ongoing"
                    : r.incidents.length > 0
                    ? `down ${formatDuration(downtimeOnDay(r.incidents, r.day))}`
                    : "downtime detected"}
                </span>
              </span>
              {r.heartbeat && (
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {formatUptime(r.heartbeat.uptimePercentage)} that day
                  {r.incidents.length === 0 && <> · {r.heartbeat.totalChecks} checks</>}
                </span>
              )}
            </div>
            {r.incidents.length > 0 && (
              <p className="mt-1 pl-[18px] text-xs tabular-nums text-muted-foreground">
                {r.incidents.map((i) => incidentRange(i, r.day)).join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>
      {rows.length > MAX_LISTED && (
        <p className="mt-4 text-xs text-muted-foreground">
          Showing the {MAX_LISTED} most recent of {rows.length} days with downtime.
        </p>
      )}
    </InsetCard>
  );
}
