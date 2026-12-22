"use client";

import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, X, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { faviconUrl } from "@/components/status/BrandLogo";
import { latestChange, resolveStatus } from "@/lib/liveStatus";
import {
  classifyStatus,
  formatUptime,
  formatUtc,
  makeComparator,
  statusPresentation,
  uptimeBarClass,
  uptimeColorClass,
  type SortKey,
  type StatusClass,
} from "@/lib/publicMonitors";
import { normalizeQuery, unpackRow, withLive, type DirectoryRow, type PackedRow } from "./directoryRows";
import styles from "./StatusDirectory.module.css";
import { useLiveFeed } from "./useLiveStatus";

type StatusFilter = "all" | "operational" | "down" | "degraded" | "other";
type TypeFilter = "all" | "website" | "api";

type Tone = "up" | "down" | "degraded" | "muted";

// statusPresentation collapses "degraded" into the red "down" tone; here we
// pull it back out to amber so a partial degradation doesn't read as a hard outage.
function present(status: string): { label: string; tone: Tone } {
  if (classifyStatus(status) === "degraded") return { label: "Degraded", tone: "degraded" };
  return statusPresentation(status);
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "worst", label: "Issues first" },
  { value: "name", label: "Name A to Z" },
  { value: "uptime-desc", label: "Highest uptime" },
  { value: "uptime-asc", label: "Lowest uptime" },
  { value: "recent", label: "Recently checked" },
];

// One control style for every filter: fixed h-9, rounded-md, text-sm, bordered;
// active = filled. Keeps status + type filters visually identical and aligned.
function FilterChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors cursor-pointer interactive",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border text-foreground/70 hover:text-foreground hover:border-foreground/40",
      )}
    >
      {label}
      {count !== undefined && (
        <span className={cn("tabular-nums text-xs", active ? "text-background/60" : "text-foreground/40")}>{count}</span>
      )}
    </button>
  );
}

const LOGO_PX = 28;
// Longer hosts are cut off in the narrowest column, so they get a tooltip.
const TITLE_FROM = 24;

/** One card. Its look comes from StatusDirectory.module.css, by position in this markup. */
const Card = memo(function Card({ row: m, noLogo }: { row: DirectoryRow; noLogo: boolean }) {
  const { label, tone } = present(m.status);
  return (
    <li data-s={tone === "up" ? undefined : tone}>
      {/* No prefetch: a scroll through the grid would load hundreds of pages. */}
      <Link href={`/status/${m.slug}`} prefetch={false}>
        <div>
          {noLogo ? (
            <i aria-hidden="true">{m.host.charAt(0).toUpperCase()}</i>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- see BrandLogo
            <img src={faviconUrl(m.host)} alt="" data-h={m.host} width={LOGO_PX} height={LOGO_PX} loading="lazy" referrerPolicy="no-referrer" />
          )}
          <b title={m.host.length > TITLE_FROM ? m.host : undefined}>{m.host}</b>
          {m.isApi && <small>API</small>}
          <span className={uptimeColorClass(m.uptime30d)}>{formatUptime(m.uptime30d)}</span>
        </div>
        <div>
          {label}
          <i aria-hidden="true">
            <i className={uptimeBarClass(m.uptime30d)} style={{ width: `${Math.max(0, Math.min(100, m.uptime30d ?? 0))}%` }} />
          </i>
        </div>
      </Link>
    </li>
  );
});

const MAX_NAMED_DOWN = 10;

/**
 * The current state in words, for readers and for crawlers that run no
 * JavaScript: how many are up, which are down and since when.
 */
function Overview({ rows, counts }: { rows: DirectoryRow[]; counts: Record<StatusClass, number> }) {
  const down = rows
    .filter((m) => classifyStatus(m.status) === "down")
    .sort((a, b) => (b.statusChangedAt ?? 0) - (a.statusChangedAt ?? 0) || a.host.localeCompare(b.host, "en"));
  const more = down.length - MAX_NAMED_DOWN;
  const maintenance = rows.filter((m) => m.status === "maintenance").length;
  const changedAt = latestChange(rows);
  // Zero until the browser has read the feed, so no check time ages in the HTML.
  const checkedAt = rows.reduce((max, m) => Math.max(max, m.lastChecked), 0);

  return (
    <div className="mb-8 text-sm">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <span>
          <strong className="tabular-nums text-foreground">{counts.operational}</strong>{" "}
          <span className="text-muted-foreground">of {rows.length} operational</span>
        </span>
        {counts.degraded > 0 && (
          <span className="flex items-center gap-1.5 text-amber-500">
            <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
            <strong className="tabular-nums">{counts.degraded}</strong> degraded
          </span>
        )}
        {counts.down > 0 && (
          <span className="flex items-center gap-1.5 text-red-500">
            <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
            <strong className="tabular-nums">{counts.down}</strong> down
          </span>
        )}
        {maintenance > 0 && (
          <span className="text-muted-foreground">
            <strong className="tabular-nums">{maintenance}</strong> in maintenance
          </span>
        )}
        {counts.other > maintenance && (
          <span className="text-muted-foreground">
            <strong className="tabular-nums">{counts.other - maintenance}</strong> not confirmed
          </span>
        )}
        {changedAt && <span className="text-muted-foreground">Status last changed {formatUtc(changedAt)}</span>}
      </div>
      <p className="mt-3 max-w-3xl leading-relaxed text-foreground/80">
        {down.length === 0
          ? "None of these sites and APIs is down."
          : `Down: ${down
              .slice(0, MAX_NAMED_DOWN)
              .map((m) => (m.statusChangedAt ? `${m.host} since ${formatUtc(m.statusChangedAt)}` : m.host))
              .join(", ")}${more > 0 ? ` and ${more} more` : ""}.`}
      </p>
      {/* Always there, so the grid does not jump when the feed fills it in. */}
      <p className="mt-2 min-h-5 text-muted-foreground">{checkedAt > 0 && `Last check ${formatUtc(checkedAt)}`}</p>
    </div>
  );
}

export function StatusDirectoryClient({
  packed,
  showControls,
  live,
}: {
  packed: PackedRow[];
  showControls: boolean;
  live: boolean;
}) {
  const feed = useLiveFeed(live);
  const base = useMemo(() => packed.map(unpackRow), [packed]);
  const monitors = useMemo(
    () => (feed ? base.map((m) => withLive(m, resolveStatus(m, feed.monitors[m.slug]))) : base),
    [base, feed],
  );
  const [noLogo, setNoLogo] = useState<ReadonlySet<string>>(new Set());
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [type, setType] = useState<TypeFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("worst");
  const deferredQuery = useDeferredValue(query);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  // Counts over the full set (drive the status pills).
  const counts = useMemo(() => {
    const c = { operational: 0, down: 0, degraded: 0, other: 0 };
    for (const m of monitors) c[classifyStatus(m.status)]++;
    return c;
  }, [monitors]);

  const hasApi = useMemo(() => monitors.some((m) => m.isApi), [monitors]);
  const hasWebsite = useMemo(() => monitors.some((m) => !m.isApi), [monitors]);
  const showTypeFilter = hasApi && hasWebsite;

  const filtered = useMemo(() => {
    const q = normalizeQuery(deferredQuery);
    const out = monitors.filter((m) => {
      if (status !== "all" && classifyStatus(m.status) !== status) return false;
      if (type !== "all" && m.isApi !== (type === "api")) return false;
      if (q && !(m.host.toLowerCase().includes(q) || m.name.toLowerCase().includes(q))) return false;
      return true;
    });
    return out.sort(makeComparator(sortKey));
  }, [monitors, deferredQuery, status, type, sortKey]);

  const clearAll = () => {
    setQuery("");
    setStatus("all");
    setType("all");
  };

  // "/" focuses search anywhere on the page; Esc clears it while focused.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el as HTMLElement)?.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtersActive = query.trim() !== "" || status !== "all" || type !== "all";

  const statusPills = (
    [
      { key: "all", label: "All", count: monitors.length },
      { key: "operational", label: "Operational", count: counts.operational },
      { key: "degraded", label: "Degraded", count: counts.degraded },
      { key: "down", label: "Down", count: counts.down },
      { key: "other", label: "Other", count: counts.other },
    ] as { key: StatusFilter; label: string; count: number }[]
  ).filter((p) => p.key === "all" || p.count > 0);

  return (
    <div>
      {live && <Overview rows={monitors} counts={counts} />}
      {showControls && (
      <>
      {/* Controls: search + sort on top, aligned filter chips below */}
      <div className="mb-6 space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <label htmlFor={searchId} className="sr-only">
              Search monitors by name or domain
            </label>
            <Input
              id={searchId}
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
              placeholder={`Search ${monitors.length} sites and APIs…`}
              autoComplete="off"
              spellCheck={false}
              aria-controls="status-results"
              className="h-9 pl-9 pr-9"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground cursor-pointer interactive"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1.5 font-sans text-xs text-muted-foreground sm:block">
                /
              </kbd>
            )}
          </div>

          <div className="relative shrink-0">
            <label htmlFor={`${searchId}-sort`} className="sr-only">
              Sort monitors
            </label>
            <select
              id={`${searchId}-sort`}
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as SortKey)}
              className="h-9 w-full cursor-pointer appearance-none rounded-md border border-input bg-transparent pl-3 pr-8 text-sm text-foreground outline-none transition-colors hover:border-foreground/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-primary sm:w-52"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value} className="bg-background text-foreground">
                  Sort: {o.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
            {statusPills.map((p) => (
              <FilterChip key={p.key} active={status === p.key} onClick={() => setStatus(p.key)} label={p.label} count={p.count} />
            ))}
          </div>
          {showTypeFilter && (
            <>
              <span className="mx-1 hidden h-5 w-px self-center bg-border sm:block" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by type">
                {([
                  { key: "all", label: "All types" },
                  { key: "website", label: "Websites" },
                  { key: "api", label: "APIs" },
                ] as { key: TypeFilter; label: string }[]).map((t) => (
                  <FilterChip key={t.key} active={type === t.key} onClick={() => setType(t.key)} label={t.label} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Result count (announced to screen readers) */}
      <p id="status-results-count" role="status" aria-live="polite" className="mb-4 text-sm text-muted-foreground">
        Showing {filtered.length} of {monitors.length}. Percentages are 30-day uptime.
        {filtersActive && (
          <button
            type="button"
            onClick={clearAll}
            className="ml-3 text-foreground/70 underline-offset-2 hover:text-foreground hover:underline cursor-pointer interactive"
          >
            Clear filters
          </button>
        )}
      </p>
      </>
      )}

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-foreground/80">No monitors match “{query.trim()}”.</p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-3 text-sm text-foreground underline underline-offset-4 cursor-pointer interactive"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul
          id="status-results"
          className={cn(styles.grid, "grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3")}
          // Image errors do not bubble, but they can be caught on the way down:
          // one handler for the grid, not one component per logo.
          onErrorCapture={(e) => {
            const host = (e.target as HTMLElement).dataset?.h;
            if (host) setNoLogo((prev) => new Set(prev).add(host));
          }}
        >
          {filtered.map((m) => (
            <Card key={m.slug} row={m} noLogo={noLogo.has(m.host)} />
          ))}
        </ul>
      )}
    </div>
  );
}
