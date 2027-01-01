/**
 * Client for the public-monitors endpoints exposed by the exit1 Cloud Functions
 * (via app.exit1.dev hosting rewrites). These power the curated uptime landing
 * pages at /status and /status/<slug>. Stats and history are precomputed there
 * and cached here for hours. The current status does not wait for that: it comes
 * from the check runners' live feed (liveStatus.ts, statusPageData.ts).
 */

export const API_BASE = process.env.NEXT_PUBLIC_EXIT1_API_BASE || "https://app.exit1.dev";
const REVALIDATE_SECONDS = 3600;
/**
 * How old one monitor's stats and history may get. Status changes do not wait
 * for this (a push expires the page), so it only bounds uptime figures, the
 * response chart and outage history. Must equal `revalidate` in
 * app/status/[slug]/page.tsx: Next uses the lowest value on the page.
 */
export const MONITOR_REVALIDATE_SECONDS = 21600;

/**
 * How far back the daily history and `uptime90d` really go: PUBLIC_HISTORY_DAYS
 * in the backend (functions/src/public-monitor-uptime.ts). With today that is 61 bars.
 */
export const HISTORY_DAYS = 60;
/** The window for the outage list. Only the exact outages reach this far. */
export const OUTAGE_WINDOW_DAYS = 90;

export type HeartbeatDay = {
  day: number; // start-of-day UTC, ms
  status: "online" | "offline" | "unknown";
  uptimePercentage: number | null;
  totalChecks: number;
  responseMs: number | null;
};

export type MonitorStats = {
  uptime7d: number | null;
  uptime30d: number | null;
  uptime90d: number | null; // the whole history, which is HISTORY_DAYS and not 90
  avgResponseMs: number | null;
  totalChecks30d: number;
};

export type MonitorIndexEntry = {
  slug: string;
  name: string;
  url: string;
  host: string;
  type: string;
  status: string;
  lastChecked: number;
  uptime30d: number | null;
  // Days (in the history window) with at least one recorded check. Backend added
  // this for the data-maturity guard; optional so a frontend deploy that lands
  // before the backend deploy doesn't deindex everything.
  daysWithData?: number;
};

/**
 * One outage window, built by the backend from the probe history. Firewall
 * blocks and single-probe blips are already filtered out.
 */
export type PublicIncident = {
  id: string; // startedAt ms as a string, stable
  startedAt: number; // ms, first failed probe
  endedAt: number | null; // ms, first successful probe after; null while ongoing
  durationMs: number; // for ongoing: up to the last probe when the snapshot was built
  ongoing: boolean;
  probes: number; // failed probes in the window
  statusCode: number | null; // representative HTTP status of failed probes (0/null = no response)
  error: string | null; // representative error text, <= 200 chars
  confirmedFromTwoRegions: boolean;
};

export type MonitorPage = MonitorIndexEntry & {
  checkId: string;
  // "vendor_status": the site's bot firewall refuses every monitoring probe,
  // so up/down comes from the vendor's official status API and there is no
  // response time. Optional so an older backend payload still renders.
  source?: "direct" | "vendor_status";
  stats: MonitorStats;
  heartbeat: HeartbeatDay[];
  updatedAt: number;
  // When the status last changed, and to what. Only written by the backend's
  // transition push. Trust statusChangedAt only while statusChangedTo matches
  // status: a missed push leaves an old timestamp behind (see statusSince).
  statusChangedAt?: number;
  statusChangedTo?: string;
  // How often the check runs. Only the runners' live feed knows it.
  intervalSeconds?: number | null;
  // Newest first, up to a year back, so old outage pages keep working. Use
  // recentOutages() for anything that says "in the last 90 days". Optional: the site may deploy before the
  // backend, and a missing field renders exactly like no incidents.
  incidents?: PublicIncident[];
};

/**
 * The few fields the status line and the instant answer print. Small on
 * purpose: it is passed to client components, which keep it live
 * (components/status/useLiveStatus.ts). No check or refresh times in here: they
 * differ on every render, which turns each regeneration into a paid ISR write.
 */
export type StatusSnapshot = Pick<MonitorPage, "slug" | "name" | "host" | "status" | "source"> & {
  statusChangedAt: number | null;
  intervalSeconds: number | null;
  stats: Pick<MonitorStats, "uptime30d" | "avgResponseMs">;
};

export function toStatusSnapshot(m: MonitorPage): StatusSnapshot {
  return {
    slug: m.slug,
    name: m.name,
    host: m.host,
    status: m.status,
    source: m.source,
    statusChangedAt: statusSince(m),
    intervalSeconds: m.intervalSeconds ?? null,
    stats: { uptime30d: m.stats.uptime30d, avgResponseMs: m.stats.avgResponseMs },
  };
}

/** When the current status began, or null when we can't say for sure. */
export function statusSince(m: Pick<MonitorPage, "status" | "statusChangedAt" | "statusChangedTo">): number | null {
  return m.statusChangedAt && m.statusChangedTo === m.status ? m.statusChangedAt : null;
}

/**
 * `revalidate` is the caller's own page window: this response is shared, and a
 * shorter window here would pull a longer-lived page down to it.
 */
export async function getAllPublicMonitors(revalidate = REVALIDATE_SECONDS): Promise<MonitorIndexEntry[]> {
  try {
    const res = await fetch(`${API_BASE}/v1/public/monitors`, {
      next: { revalidate },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { monitors?: MonitorIndexEntry[] };
    return Array.isArray(json.monitors) ? json.monitors : [];
  } catch {
    return [];
  }
}

const LIST_ATTEMPTS = 3;
const READ_TIMEOUT_MS = 8000;

/**
 * The list for pages that are wrong without it. Throws after a few tries, so a
 * regeneration keeps the last good page and a build fails instead of deploying
 * an empty directory. Only local development may go without a backend.
 */
export async function loadPublicMonitors(revalidate = REVALIDATE_SECONDS): Promise<MonitorIndexEntry[]> {
  for (let attempt = 1; attempt <= LIST_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(`${API_BASE}/v1/public/monitors`, {
        next: { revalidate },
        // Also keeps React from answering a retry with the failed response.
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      });
      const json = res.ok ? ((await res.json()) as { monitors?: MonitorIndexEntry[] }) : null;
      if (Array.isArray(json?.monitors) && json.monitors.length > 0) return json.monitors;
    } catch {
      // Try again below.
    }
    if (process.env.NODE_ENV !== "production") return [];
    if (attempt < LIST_ATTEMPTS) await new Promise((r) => setTimeout(r, attempt * 500));
  }
  throw new Error("public monitors could not be read");
}

/** Cache tag for one monitor's data; /api/status-refresh expires it on a transition. */
export const statusTag = (slug: string) => `status:${slug}`;

/** The monitor, null when the backend says it does not exist, "failed" when it could not be read. */
async function readMonitor(slug: string, fresh: boolean, revalidate = MONITOR_REVALIDATE_SECONDS): Promise<MonitorPage | null | "failed"> {
  try {
    // fresh=1 skips the backend's own caches. Next's data cache (and ISR) is
    // the only cache this needs, and /api/status-refresh can expire that one;
    // a CDN copy it can't reach would re-render a page from pre-outage data.
    const res = await fetch(
      `${API_BASE}/v1/public/monitor?slug=${encodeURIComponent(slug)}${fresh ? "&fresh=1" : ""}`,
      {
        next: { revalidate, tags: [statusTag(slug)] },
        // Also keeps React from answering a retry with the failed response.
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      },
    );
    // 400 is a path that cannot be a slug, like /status/_.
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) return "failed";
    const json = (await res.json()) as { monitor?: MonitorPage };
    return json.monitor ?? "failed";
  } catch {
    return "failed";
  }
}

export async function getPublicMonitor(slug: string): Promise<MonitorPage | null> {
  const monitor = await readMonitor(slug, true);
  return monitor === "failed" ? null : monitor;
}

/**
 * For pages: a backend hiccup falls back to the backend's CDN copy, then
 * throws. Next retries a render that threw. A null here would be stored as a
 * 404 for the page's whole revalidation window.
 */
export async function loadPublicMonitor(slug: string, revalidate?: number): Promise<MonitorPage | null> {
  let monitor = await readMonitor(slug, true, revalidate);
  if (monitor === "failed") monitor = await readMonitor(slug, false, revalidate);
  // A build asks for every page in one burst, which the backend can turn away
  // for a moment. One such answer must not fail the whole deploy.
  if (process.env.NEXT_PHASE === "phase-production-build") {
    for (let wait = 1000; monitor === "failed" && wait <= 8000; wait *= 2) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      monitor = await readMonitor(slug, true, revalidate);
    }
  }
  if (monitor === "failed") throw new Error(`public monitor ${slug} could not be read`);
  return monitor;
}

/** Human-readable status label + tone for badges. */
export function statusPresentation(status: string): { label: string; tone: "up" | "down" | "muted" } {
  const s = status.toLowerCase();
  if (s === "online" || s === "up") return { label: "Operational", tone: "up" };
  if (s === "offline" || s === "down") return { label: "Down", tone: "down" };
  if (s === "degraded") return { label: "Degraded", tone: "down" };
  if (s === "disabled") return { label: "Paused", tone: "muted" };
  if (s === "maintenance") return { label: "Maintenance", tone: "muted" };
  return { label: "Unknown", tone: "muted" };
}

export function formatUptime(pct: number | null): string {
  // Unknown is not 0.
  if (typeof pct !== "number" || !Number.isFinite(pct) || pct < 0) return "n/a";
  // Rounded down, so only a true 100 reads 100%. The nudge absorbs floating
  // point error (99.99 held as 99.98999...). Decimals only when there are any.
  const floored = pct >= 100 ? 100 : Math.min(9999, Math.floor(pct * 100 + 1e-7)) / 100;
  return `${floored % 1 === 0 ? floored.toFixed(0) : floored.toFixed(2)}%`;
}

export function formatResponse(ms: number | null): string {
  if (ms == null) return "n/a";
  return `${Math.round(ms)} ms`;
}

/** Coarse health bucket used for counts, the summary bar, and worst-first sort. */
export type StatusClass = "operational" | "down" | "degraded" | "other";

export function classifyStatus(status: string): StatusClass {
  const s = status.toLowerCase();
  if (s === "online" || s === "up") return "operational";
  if (s === "offline" || s === "down") return "down";
  if (s === "degraded") return "degraded";
  return "other"; // disabled / paused / maintenance / unknown
}

/** Coarse type bucket for the Websites vs APIs filter. */
export function classifyType(type: string): "api" | "website" {
  return /rest|api/i.test(type) ? "api" : "website";
}

export type SortKey = "worst" | "name" | "uptime-desc" | "uptime-asc" | "recent";

// Surface problems first: down → degraded → other → operational.
const STATUS_RANK: Record<StatusClass, number> = { down: 0, degraded: 1, other: 2, operational: 3 };

/** The fields sorting needs, so the directory can sort rows smaller than an index entry. */
export type SortableMonitor = Pick<MonitorIndexEntry, "host" | "status" | "uptime30d" | "lastChecked">;

// Fixed locale: the server and a visitor's browser must agree on the order.
const byName = (a: SortableMonitor, b: SortableMonitor) => a.host.localeCompare(b.host, "en");
// Nulls always sort last regardless of direction.
const cmpUptime = (a: SortableMonitor, b: SortableMonitor, dir: 1 | -1) => {
  const av = a.uptime30d;
  const bv = b.uptime30d;
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  return (av - bv) * dir;
};

/** Comparator factory backed entirely by real index fields. */
export function makeComparator(sortKey: SortKey): (a: SortableMonitor, b: SortableMonitor) => number {
  switch (sortKey) {
    case "name":
      return byName;
    case "uptime-desc":
      return (a, b) => cmpUptime(a, b, -1) || byName(a, b);
    case "uptime-asc":
      return (a, b) => cmpUptime(a, b, 1) || byName(a, b);
    case "recent":
      return (a, b) => (b.lastChecked || 0) - (a.lastChecked || 0) || byName(a, b);
    case "worst":
    default:
      return (a, b) =>
        STATUS_RANK[classifyStatus(a.status)] - STATUS_RANK[classifyStatus(b.status)] ||
        cmpUptime(a, b, 1) ||
        byName(a, b);
  }
}

/** Tailwind text class coloring an uptime number by health (green is reserved for status dots). */
export function uptimeColorClass(pct: number | null): string {
  if (pct == null) return "text-muted-foreground";
  if (pct >= 99.9) return "text-foreground/70";
  if (pct >= 99) return "text-foreground";
  if (pct >= 95) return "text-amber-500";
  return "text-red-500";
}

/**
 * Subtle status-tinted gradient wash for cards: a softer status signal than a
 * dot. Operational greens, down reds, degraded ambers; muted/unknown stays
 * neutral so paused entries don't get a false tint. Layers as a background
 * image, so card hover background-colors still apply underneath.
 */
export function statusGradientClass(status: string): string {
  switch (classifyStatus(status)) {
    case "operational":
      return "bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent";
    case "down":
      return "bg-gradient-to-br from-red-500/10 via-transparent to-transparent";
    case "degraded":
      return "bg-gradient-to-br from-amber-500/10 via-transparent to-transparent";
    default:
      return "";
  }
}

/** Tailwind bg class for the proportional uptime bar. */
export function uptimeBarClass(pct: number | null): string {
  if (pct == null) return "bg-transparent";
  if (pct >= 99) return "bg-foreground/25";
  if (pct >= 95) return "bg-amber-500/60";
  return "bg-red-500/70";
}

// Vercel charges no ISR write units when a regeneration produces byte-identical
// output, so everything rendered into these pages must be deterministic for a
// given data snapshot: absolute dates, never "3 min ago".
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "06:10 UTC on 21 Oct 2026". Absolute on purpose: an LLM quoting the page, or
 * a cached copy read hours later, must not turn "1 hour ago" into a lie. Fixed
 * format (no toLocale*) so the ISR output stays byte-identical per snapshot.
 */
export function formatUtc(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} UTC on ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "21 Oct 2026" (UTC). Same fixed format as formatUtc, date only. */
export function formatUtcDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "06:10" (UTC, no suffix) for building ranges like "06:10 to 11:40 UTC". */
export function formatUtcClock(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

/**
 * "5 h 30 m" in prose, "5h 30m" with compact (titles). Minute-granular and
 * never below 1 m, so a short outage doesn't read as "0 m".
 */
export function formatDuration(ms: number, compact = false): string {
  const mins = Math.max(1, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const sep = compact ? "" : " ";
  if (h === 0) return `${m}${sep}m`;
  if (m === 0) return `${h}${sep}h`;
  return `${h}${sep}h ${m}${sep}m`;
}

// ---------------------------------------------------------------------------
// Per-day outage pages (/status/<slug>/outages/<YYYY-MM-DD>)
// ---------------------------------------------------------------------------

const DAY_MS = 86_400_000;

/** Today or yesterday (UTC): an outage of that day may still be on its way into the incident list. */
export function isRecentDay(dayStart: number, now: number): boolean {
  return dayStart <= now && now - dayStart < 2 * DAY_MS;
}

/** "2026-10-21" for the UTC day containing ms. */
export function utcDayKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Start-of-day UTC ms for a "YYYY-MM-DD" key, or null when it isn't a real date. */
export function parseUtcDayKey(key: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const ms = Date.parse(`${key}T00:00:00Z`);
  if (Number.isNaN(ms) || utcDayKey(ms) !== key) return null; // rejects 2026-02-31
  return ms;
}

/** The backend rebuilds incidents hourly, so a snapshot is at most this far behind a recovery. */
const MAX_INCIDENT_LAG_MS = 90 * 60_000;

/**
 * The monitor's incidents as every page should read them. The status is live
 * but incidents are rebuilt hourly, so an incident is ongoing only while the
 * monitor is down right now. One that was still open in the snapshot ends when
 * the status changed back, if that is near enough to be the same outage, else
 * where the snapshot ends.
 */
export function liveIncidents(m: MonitorPage): PublicIncident[] {
  const downNow = classifyStatus(m.status) === "down";
  const upSince = classifyStatus(m.status) === "operational" ? statusSince(m) : null;
  return (m.incidents ?? []).map((i) => {
    if (i.ongoing && downNow) return { ...i, endedAt: null };
    const seenUntil = i.startedAt + i.durationMs;
    const lag = upSince && i.ongoing ? upSince - seenUntil : -1;
    const endedAt = i.endedAt ?? (lag > 0 && lag <= MAX_INCIDENT_LAG_MS ? upSince! : seenUntil);
    return { ...i, ongoing: false, endedAt, durationMs: i.ongoing ? endedAt - i.startedAt : i.durationMs };
  });
}

const SAME_CHANGE_MS = 10 * 60_000;

/** The status changed after the backend last built the incident list, and no incident in it covers that. */
export function hasUnlistedChange(m: MonitorPage): boolean {
  const incidents = liveIncidents(m);
  if (classifyStatus(m.status) === "down") return !incidents.some((i) => i.ongoing);
  const since = statusSince(m);
  if (!since || !m.updatedAt || since <= m.updatedAt) return false;
  return !incidents.some((i) => Math.abs(incidentEnd(i) - since) <= SAME_CHANGE_MS);
}

/** What the outage history has to admit while it lags the live status, or null. */
export function unlistedNote(m: MonitorPage, name: string): string | null {
  if (!hasUnlistedChange(m)) return null;
  // "unknown" means a probe was refused, so its start is no date of a change.
  const since = m.status === "unknown" ? null : statusSince(m);
  const what =
    classifyStatus(m.status) === "down"
      ? `${name} is down right now${since ? `, since ${formatUtc(since)}` : ""}. This outage`
      : `The status of ${name} changed${since ? ` at ${formatUtc(since)}` : " recently"}. That change`;
  return `${what} is not in the outage history yet. It usually appears within two hours.`;
}

/** When the incident stopped (or, while ongoing, the latest point the snapshot covers). */
export function incidentEnd(i: PublicIncident): number {
  return i.endedAt ?? i.startedAt + i.durationMs;
}

/** Incidents overlapping the UTC day starting at dayStart, oldest first. */
export function incidentsOnDay(incidents: PublicIncident[] | undefined, dayStart: number): PublicIncident[] {
  const dayEnd = dayStart + DAY_MS;
  return (incidents ?? [])
    .filter((i) => i.startedAt < dayEnd && Math.max(incidentEnd(i), i.startedAt + 1) > dayStart)
    .sort((a, b) => a.startedAt - b.startedAt);
}

/** Downtime inside one UTC day, with incidents that cross midnight clipped to it. */
export function downtimeOnDay(incidents: PublicIncident[], dayStart: number): number {
  const dayEnd = dayStart + DAY_MS;
  return incidents.reduce(
    (sum, i) => sum + Math.max(0, Math.min(incidentEnd(i), dayEnd) - Math.max(i.startedAt, dayStart)),
    0,
  );
}

/** Every UTC day key with at least one incident, oldest first. */
export function outageDayKeys(incidents: PublicIncident[] | undefined): string[] {
  const keys = new Set<string>();
  for (const i of incidents ?? []) {
    const last = Math.max(incidentEnd(i) - 1, i.startedAt);
    for (let d = parseUtcDayKey(utcDayKey(i.startedAt))!; d <= last; d += DAY_MS) {
      keys.add(utcDayKey(d));
    }
  }
  return [...keys].sort();
}

export type OutageRow = {
  day: number; // start-of-day UTC ms
  key: string | null; // day key of its outage page, null when only the daily history knows the day
  incidents: PublicIncident[];
  heartbeat: HeartbeatDay | null;
};

export type RecentOutages = {
  windowDays: number; // what `recent` covers, and so what the text may claim
  recent: OutageRow[]; // newest first
  earlier: OutageRow[]; // days before the window, newest first
};

/**
 * The outage days for the page and its FAQ, split by age. The backend keeps
 * outages for a year, so a count of all of them is not "the last 90 days". An
 * outage that ran into the window counts with the days inside it. Without any
 * exact outage in the window, the daily history answers, for its shorter span.
 */
export function recentOutages(m: MonitorPage, now = Date.now()): RecentOutages {
  const live = liveIncidents(m);
  const rows = outageDayKeys(live)
    .reverse()
    .map((key): OutageRow => {
      const day = parseUtcDayKey(key)!;
      return {
        day,
        key,
        incidents: incidentsOnDay(live, day),
        heartbeat: m.heartbeat.find((h) => h.day === day) ?? null,
      };
    });
  const windowStart = parseUtcDayKey(utcDayKey(now))! - OUTAGE_WINDOW_DAYS * DAY_MS;
  const recent = rows.filter((r) => r.day >= windowStart);
  const earlier = rows.filter((r) => r.day < windowStart);
  if (recent.length > 0) return { windowDays: OUTAGE_WINDOW_DAYS, recent, earlier };

  const historyStart = parseUtcDayKey(utcDayKey(now))! - HISTORY_DAYS * DAY_MS;
  const fromHistory = offlineDays(m.heartbeat)
    .filter((h) => h.day >= historyStart)
    .map((h): OutageRow => ({ day: h.day, key: null, incidents: [], heartbeat: h }));
  // An older backend sends no list at all, so then only the daily history speaks.
  const windowDays = fromHistory.length > 0 || !m.incidents ? HISTORY_DAYS : OUTAGE_WINDOW_DAYS;
  return { windowDays, recent: fromHistory, earlier };
}

/** Below this much downtime in a day, the outage page is noindexed. */
export const MIN_OUTAGE_MS_FOR_INDEX = 10 * 60_000;

export const outagePath = (slug: string, dayKey: string) => `/status/${slug}/outages/${dayKey}`;

/**
 * "06:10 to 11:40 UTC" when the incident sits inside the day, a full timestamp
 * on any side that crosses midnight, "since 18:05 UTC" while ongoing.
 */
export function incidentRange(i: PublicIncident, dayStart: number): string {
  const sameDay = (ms: number) => ms >= dayStart && ms < dayStart + DAY_MS;
  const start = sameDay(i.startedAt) ? `${formatUtcClock(i.startedAt)} UTC` : formatUtc(i.startedAt);
  if (i.ongoing || i.endedAt == null) return `since ${start}`;
  if (sameDay(i.startedAt) && sameDay(i.endedAt)) {
    return `${formatUtcClock(i.startedAt)} to ${formatUtcClock(i.endedAt)} UTC`;
  }
  const end = sameDay(i.endedAt) ? `${formatUtcClock(i.endedAt)} UTC` : formatUtc(i.endedAt);
  return `${start} to ${end}`;
}

/** "HTTP 503" or "no response". */
export function incidentFailure(i: PublicIncident): string {
  return i.statusCode ? `HTTP ${i.statusCode}` : "no response";
}

// ---------------------------------------------------------------------------
// SEO / data-maturity helpers
//
// These curated status pages exist to rank for "is X down", "X uptime", etc.
// A page with only a day or two of history is thin, near-duplicate content that
// drags the whole /status section's quality. We require a minimum amount of
// real history before a page is allowed into the sitemap and indexed.
// ---------------------------------------------------------------------------

/** Minimum days of recorded data before a monitor page is indexable. */
export const MIN_DAYS_FOR_INDEX = 7;

/** Count of the days in the history that recorded at least one check. */
export function countDaysWithData(heartbeat: HeartbeatDay[]): number {
  return heartbeat.reduce((n, d) => (d.totalChecks > 0 ? n + 1 : n), 0);
}

/**
 * Is this index entry mature enough to index? Backends that predate
 * `daysWithData` report `undefined`; we treat that as mature so a frontend
 * deploy ahead of the backend doesn't deindex the whole section.
 */
export function isIndexEntryMature(m: MonitorIndexEntry): boolean {
  return (m.daysWithData ?? MIN_DAYS_FOR_INDEX) >= MIN_DAYS_FOR_INDEX;
}

/** Detail-page maturity, computed from the full heartbeat we already have. */
export function isMonitorPageMature(m: MonitorPage): boolean {
  return countDaysWithData(m.heartbeat) >= MIN_DAYS_FOR_INDEX;
}

/** Brand/display name for headings & copy; falls back to the bare host. */
export function displayName(m: { name?: string | null; host: string }): string {
  const n = m.name?.trim();
  return n && n.toLowerCase() !== m.host.toLowerCase() ? n : m.host;
}

/** Plain-English current-state phrase keyed off the coarse status bucket. */
export function statusPhrase(status: string): { isDown: boolean; phrase: string } {
  const c = classifyStatus(status);
  if (c === "down") return { isDown: true, phrase: "appears to be down" };
  if (c === "degraded") return { isDown: false, phrase: "is up but degraded" };
  if (c === "operational") return { isDown: false, phrase: "is up and running normally" };
  if (status.toLowerCase() === "maintenance") return { isDown: false, phrase: "is in maintenance" };
  return { isDown: false, phrase: "could not be verified at the last check" };
}

/** The status and when it began, as one clause: "github.com has been down since 06:10 UTC on 21 Oct 2026". */
export function statusSentence(host: string, status: string, changedAt: number | null): string {
  const { isDown, phrase } = statusPhrase(status);
  if (!changedAt) return `${host} ${phrase}`;
  const since = `since ${formatUtc(changedAt)}`;
  if (isDown) return `${host} has been down ${since}`;
  if (status.toLowerCase() === "maintenance") return `${host} has been in maintenance ${since}`;
  return `${host} ${phrase}, with no status change ${since}`;
}

/** "Sep 14, 2025" in UTC (heartbeat days are UTC day-starts). */
export function formatDateUTC(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Days with recorded downtime in the daily history, newest first. */
function offlineDays(heartbeat: HeartbeatDay[]): HeartbeatDay[] {
  return heartbeat.filter((d) => d.totalChecks > 0 && d.status === "offline").reverse();
}
