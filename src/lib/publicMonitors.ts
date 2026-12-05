/**
 * Client for the public-monitors endpoints exposed by the exit1 Cloud Functions
 * (via app.exit1.dev hosting rewrites). These power the curated uptime landing
 * pages at /status and /status/<slug>. All data is precomputed server-side and
 * CDN-cached; we fetch it with ISR (hourly) so pages stay fresh without rebuilds.
 */

import type { StatusBrandNote } from "@/content/statusBrandNotes";

export const API_BASE = process.env.NEXT_PUBLIC_EXIT1_API_BASE || "https://app.exit1.dev";
const REVALIDATE_SECONDS = 3600;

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
  uptime90d: number | null;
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
  // Days (in the 90-day window) with at least one recorded check. Backend added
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
  // Newest first, last 90 days. Optional: the site may deploy before the
  // backend, and a missing field renders exactly like no incidents.
  incidents?: PublicIncident[];
};

/**
 * The few fields the status line and the instant answer print. Small on
 * purpose: it is passed to client components, which refresh it on load
 * (components/status/useLiveStatus.ts).
 */
export type StatusSnapshot = Pick<
  MonitorPage,
  "slug" | "name" | "host" | "status" | "lastChecked" | "updatedAt" | "statusChangedAt" | "statusChangedTo" | "source"
> & { stats: Pick<MonitorStats, "uptime30d" | "avgResponseMs"> };

export function toStatusSnapshot(m: MonitorPage): StatusSnapshot {
  return {
    slug: m.slug,
    name: m.name,
    host: m.host,
    status: m.status,
    lastChecked: m.lastChecked,
    updatedAt: m.updatedAt,
    statusChangedAt: m.statusChangedAt,
    statusChangedTo: m.statusChangedTo,
    source: m.source,
    stats: { uptime30d: m.stats.uptime30d, avgResponseMs: m.stats.avgResponseMs },
  };
}

/** When the current status began, or null when we can't say for sure. */
export function statusSince(m: Pick<MonitorPage, "status" | "statusChangedAt" | "statusChangedTo">): number | null {
  return m.statusChangedAt && m.statusChangedTo === m.status ? m.statusChangedAt : null;
}

/**
 * When exit1 last probed the service, or null when that is not known to be
 * fresh. The hourly refresh takes it from the probe history, so it sits within
 * minutes of updatedAt (a transition push sets it later still). A value well
 * before updatedAt means a stalled check or the old deferred field: don't print it.
 */
export function lastProbed(m: Pick<MonitorPage, "lastChecked" | "updatedAt">): number | null {
  if (!m.lastChecked) return null;
  return m.lastChecked >= (m.updatedAt || 0) - 30 * 60 * 1000 ? m.lastChecked : null;
}

export async function getAllPublicMonitors(): Promise<MonitorIndexEntry[]> {
  try {
    const res = await fetch(`${API_BASE}/v1/public/monitors`, {
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { monitors?: MonitorIndexEntry[] };
    return Array.isArray(json.monitors) ? json.monitors : [];
  } catch {
    return [];
  }
}

/** Cache tag for one monitor's data; /api/status-refresh expires it on a transition. */
export const statusTag = (slug: string) => `status:${slug}`;

export async function getPublicMonitor(slug: string): Promise<MonitorPage | null> {
  try {
    // fresh=1 skips the backend's own caches. Next's data cache (and ISR) is
    // the only cache this needs, and /api/status-refresh can expire that one;
    // a CDN copy it can't reach would re-render a page from pre-outage data.
    const res = await fetch(
      `${API_BASE}/v1/public/monitor?slug=${encodeURIComponent(slug)}&fresh=1`,
      { next: { revalidate: REVALIDATE_SECONDS, tags: [statusTag(slug)] } },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { monitor?: MonitorPage };
    return json.monitor ?? null;
  } catch {
    return null;
  }
}

/** Human-readable status label + tone for badges. */
export function statusPresentation(status: string): { label: string; tone: "up" | "down" | "muted" } {
  const s = status.toLowerCase();
  if (s === "online" || s === "up") return { label: "Operational", tone: "up" };
  if (s === "offline" || s === "down") return { label: "Down", tone: "down" };
  if (s === "degraded") return { label: "Degraded", tone: "down" };
  if (s === "disabled") return { label: "Paused", tone: "muted" };
  return { label: "Unknown", tone: "muted" };
}

export function formatUptime(pct: number | null): string {
  if (pct == null) return "n/a";
  // Show two decimals only when not a whole number, capped sensibly.
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(2)}%`;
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
  return "other"; // disabled / paused / unknown
}

/** Coarse type bucket for the Websites vs APIs filter. */
export function classifyType(type: string): "api" | "website" {
  return /rest|api/i.test(type) ? "api" : "website";
}

export type SortKey = "worst" | "name" | "uptime-desc" | "uptime-asc" | "recent";

// Surface problems first: down → degraded → other → operational.
const STATUS_RANK: Record<StatusClass, number> = { down: 0, degraded: 1, other: 2, operational: 3 };

const byName = (a: MonitorIndexEntry, b: MonitorIndexEntry) => a.host.localeCompare(b.host);
// Nulls always sort last regardless of direction.
const cmpUptime = (a: MonitorIndexEntry, b: MonitorIndexEntry, dir: 1 | -1) => {
  const av = a.uptime30d;
  const bv = b.uptime30d;
  if (av == null && bv == null) return 0;
  if (av == null) return 1;
  if (bv == null) return -1;
  return (av - bv) * dir;
};

/** Comparator factory backed entirely by real index fields. */
export function makeComparator(sortKey: SortKey): (a: MonitorIndexEntry, b: MonitorIndexEntry) => number {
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
 * Subtle status-tinted gradient wash for cards — a softer status signal than a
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

/**
 * Coarse "last checked" label, e.g. "within the last hour".
 *
 * Deliberately hour-granular: Vercel charges no ISR write units when a
 * regeneration produces byte-identical output, so everything rendered into
 * these ISR pages must be deterministic for a given data snapshot. A
 * minute-level "3 min ago" re-derives from Date.now() and changes on every
 * regeneration, forcing a full write each time — and it overstates precision
 * anyway, since the underlying fetch cache refreshes hourly.
 */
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

/**
 * The monitor's incidents as every page should read them. The status push
 * updates monitor.status at once but incidents only hourly, so an incident is
 * ongoing only while the monitor is down right now. Anything else gets a
 * concrete end (startedAt + durationMs when the backend left endedAt null).
 */
export function liveIncidents(m: MonitorPage): PublicIncident[] {
  const downNow = classifyStatus(m.status) === "down";
  return (m.incidents ?? []).map((i) => {
    const ongoing = i.ongoing && downNow;
    return { ...i, ongoing, endedAt: ongoing ? null : (i.endedAt ?? i.startedAt + i.durationMs) };
  });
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

export function lastCheckedLabel(ms: number, now: number = Date.now()): string {
  if (!ms) return "n/a";
  const hrs = Math.floor((now - ms) / 3_600_000);
  if (hrs < 1) return "within the last hour";
  if (hrs < 24) return `${hrs} ${hrs === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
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

/** Count of 90-day-window days that recorded at least one check. */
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
  return { isDown: false, phrase: "has an unknown status right now" };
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

/** Whole days elapsed since `ms`. */
export function daysAgo(ms: number, now: number = Date.now()): number {
  return Math.max(0, Math.floor((now - ms) / 86_400_000));
}

export type IncidentSummary = {
  outages: HeartbeatDay[]; // offline days, newest first
  daysWithData: number;
  totalOutageDays: number;
  lastOutage: HeartbeatDay | null;
  cleanStreakDays: number; // consecutive most-recent days with data and no outage
};

/** Derive a textual incident history from the heartbeat (no backend needed). */
export function summarizeIncidents(heartbeat: HeartbeatDay[]): IncidentSummary {
  const withData = heartbeat.filter((d) => d.totalChecks > 0);
  const outages = withData.filter((d) => d.status === "offline").slice().reverse();

  let cleanStreakDays = 0;
  for (let i = heartbeat.length - 1; i >= 0; i--) {
    const d = heartbeat[i];
    if (d.totalChecks <= 0) continue; // gaps don't break the streak
    if (d.status === "offline") break;
    cleanStreakDays++;
  }

  return {
    outages,
    daysWithData: withData.length,
    totalOutageDays: outages.length,
    lastOutage: outages[0] ?? null,
    cleanStreakDays,
  };
}

export type Faq = { question: string; answer: string };

/**
 * Query-matched FAQ set, rendered both visibly (crawlable) and as FAQPage
 * JSON-LD. Covers the real search variants: is-it-down, uptime %, response
 * time, recent outages, and how it's measured (E-E-A-T / trust). Curated brand
 * notes add an official-status-page answer: the "X status" query in FAQ form.
 */
export function buildFaqs(m: MonitorPage, note?: StatusBrandNote): Faq[] {
  const name = displayName(m);
  const { isDown, phrase } = statusPhrase(m.status);
  const incidents = summarizeIncidents(m.heartbeat);

  const faqs: Faq[] = [
    {
      question: `Is ${name} down right now?`,
      answer: `${
        lastProbed(m) ? `As of ${formatUtc(lastProbed(m)!)}, ` : ""
      }${m.host} ${phrase}${
        isDown && statusSince(m) ? ` (down since ${formatUtc(statusSince(m)!)})` : ""
      }. exit1.dev probes it continuously and updates this page the moment its status changes.`,
    },
    {
      question: `What is ${name}'s uptime?`,
      answer: `${m.host} has recorded ${formatUptime(m.stats.uptime30d)} uptime over the last 30 days and ${formatUptime(m.stats.uptime90d)} over the last 90 days, based on exit1.dev's independent monitoring.`,
    },
  ];

  if (m.stats.avgResponseMs != null) {
    faqs.push({
      question: `What is ${name}'s average response time?`,
      answer: `${m.host} responds in about ${formatResponse(m.stats.avgResponseMs)} on average over the last 30 days.`,
    });
  }

  // One source per render, matching IncidentHistory: exact incidents when the
  // backend sent any, heartbeat outage days otherwise.
  const live = liveIncidents(m).sort((a, b) => b.startedAt - a.startedAt);
  const latest = live[0];
  const outageDays = latest ? outageDayKeys(live).length : incidents.totalOutageDays;
  const latestText = latest
    ? latest.ongoing
      ? ` It is down right now: the current outage started at ${formatUtc(latest.startedAt)} and has lasted ${formatDuration(latest.durationMs)} so far.`
      : ` The most recent outage started at ${formatUtc(latest.startedAt)} and lasted ${formatDuration(latest.durationMs)}.`
    : incidents.lastOutage
      ? ` The most recent was ${formatDateUTC(incidents.lastOutage.day)}.`
      : "";
  faqs.push({
    question: `Has ${name} had any outages recently?`,
    answer: outageDays
      ? `exit1.dev detected downtime on ${outageDays} ${outageDays === 1 ? "day" : "days"} in the last 90 days.${latestText}`
      : `No outages have been detected for ${m.host} in the last 90 days.`,
  });

  if (note?.officialStatus) {
    faqs.push({
      question: `Does ${name} have an official status page?`,
      answer: `Yes. ${name} publishes its own status page at ${note.officialStatus.label}. This exit1.dev page complements it with independent measurements, which often catch issues before they are officially acknowledged.`,
    });
  } else if (note?.noOfficialStatusNote) {
    faqs.push({
      question: `Does ${name} have an official status page?`,
      answer: note.noOfficialStatusNote,
    });
  }

  faqs.push({
    question: `How does exit1.dev measure ${name}'s status?`,
    answer: `exit1.dev runs automated uptime checks against ${m.host} around the clock from multiple regions, recording status and response time on every probe. The figures here are exit1.dev's own independent measurements. ${name} does not supply them.`,
  });

  return faqs;
}
