/**
 * Rules for the live status feed the check runners publish at
 * vps.exit1.dev/public/status. Pure: no fetching, no React, no Next. The
 * server render (statusPageData.ts) and the browser (useLiveStatus.ts) both go
 * through resolveStatus, so a page can never say one thing in its HTML and
 * another after hydration for the same data.
 */

import type { MonitorPage } from "./publicMonitors";

export const LIVE_STATUS_BASE = (process.env.NEXT_PUBLIC_LIVE_STATUS_BASE || "https://vps.exit1.dev").replace(/\/+$/, "");

export const liveFeedUrl = () => `${LIVE_STATUS_BASE}/public/status`;
export const liveMonitorUrl = (slug: string) => `${liveFeedUrl()}/${encodeURIComponent(slug)}`;

const LIVE_STATUSES = ["online", "offline", "unknown", "maintenance"] as const;

export type LiveStatus = {
  status: (typeof LIVE_STATUSES)[number];
  lastChecked: number | null;
  statusChangedAt: number | null;
  intervalSeconds: number | null;
  /** Who says so: our own probe, or the vendor's official status page. Null when the feed does not tell. */
  source: "direct" | "vendor_status" | null;
};

// generatedAt only proves the shape. It is no sign of age: a 304 keeps the
// body, and so the generatedAt, of the last time something changed.
export type LiveMonitor = LiveStatus & { generatedAt: number };
export type LiveFeed = { generatedAt: number; monitors: Record<string, LiveStatus> };

/** What a page knows about a status before the feed is read. */
export type KnownStatus = {
  status: string;
  /** When this status began, or null when that is not known. */
  statusChangedAt: number | null;
  intervalSeconds?: number | null;
  source?: MonitorPage["source"];
};

export type ResolvedStatus = {
  status: string;
  statusChangedAt: number | null;
  intervalSeconds: number | null;
  /** Only from the feed. Null means: do not print a "last checked" time. */
  lastChecked: number | null;
  source: MonitorPage["source"];
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const positive = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

const MAX_AHEAD_MS = 86_400_000;

/** A clock error on the runner must not pin a date from the future on a page. */
const timestamp = (v: unknown, now: number): number | null => {
  const ms = positive(v);
  return ms && ms <= now + MAX_AHEAD_MS ? ms : null;
};

const SOURCES = { probe: "direct", vendor_status: "vendor_status" } as const;

/** One monitor entry, or null when its status is not one we know how to show. */
export function parseLiveStatus(raw: unknown, now = Date.now()): LiveStatus | null {
  if (!isObject(raw)) return null;
  const status = LIVE_STATUSES.find((s) => s === raw.status);
  if (!status) return null;
  return {
    status,
    lastChecked: timestamp(raw.lastChecked, now),
    statusChangedAt: timestamp(raw.statusChangedAt, now),
    intervalSeconds: positive(raw.intervalSeconds),
    source: raw.source === "probe" || raw.source === "vendor_status" ? SOURCES[raw.source] : null,
  };
}

export function parseLiveMonitor(raw: unknown, now = Date.now()): LiveMonitor | null {
  const entry = parseLiveStatus(raw, now);
  const generatedAt = isObject(raw) ? timestamp(raw.generatedAt, now) : null;
  return entry && generatedAt ? { ...entry, generatedAt } : null;
}

/** The whole feed. One bad entry is dropped, not the feed. */
export function parseLiveFeed(raw: unknown, now = Date.now()): LiveFeed | null {
  if (!isObject(raw) || !isObject(raw.monitors)) return null;
  const generatedAt = timestamp(raw.generatedAt, now);
  if (!generatedAt) return null;
  const monitors: Record<string, LiveStatus> = Object.create(null);
  let count = 0;
  for (const [slug, value] of Object.entries(raw.monitors)) {
    const entry = parseLiveStatus(value, now);
    if (!entry) continue;
    monitors[slug] = entry;
    count++;
  }
  return count > 0 ? { generatedAt, monitors } : null;
}

/** Does the live entry describe a moment at least as late as what we know? */
function liveWins(known: KnownStatus, live: LiveStatus): boolean {
  if (known.statusChangedAt == null) return true;
  if (live.statusChangedAt != null && live.statusChangedAt >= known.statusChangedAt) return true;
  // The two disagree and the feed's change is older or undated. If the runner
  // checked after the known change, it has seen a later state all the same.
  return live.status !== known.status && (live.lastChecked ?? 0) > known.statusChangedAt;
}

/** Lay the live entry over what the page knows. A state seen earlier never replaces one seen later. */
export function resolveStatus(known: KnownStatus, live: LiveStatus | null | undefined): ResolvedStatus {
  const intervalSeconds = live?.intervalSeconds ?? known.intervalSeconds ?? null;
  const source = live?.source ?? known.source;
  if (!live) {
    return { status: known.status, statusChangedAt: known.statusChangedAt, intervalSeconds, lastChecked: null, source };
  }
  if (liveWins(known, live)) {
    return { status: live.status, statusChangedAt: live.statusChangedAt, intervalSeconds, lastChecked: live.lastChecked, source };
  }
  return {
    status: known.status,
    statusChangedAt: known.statusChangedAt,
    intervalSeconds,
    // The check time only belongs next to the status that check saw.
    lastChecked: live.status === known.status ? live.lastChecked : null,
    source,
  };
}

/**
 * The one date behind "Status last changed", JSON-LD dateModified and sitemap
 * lastmod. "unknown" means our probe was refused, not that the service changed,
 * so it carries no date.
 */
export function lastMeaningfulChange(s: { status: string; statusChangedAt?: number | null }): number | null {
  return s.status === "unknown" ? null : (s.statusChangedAt ?? null);
}

/** The newest meaningful change in a list, for the hub. */
export function latestChange(list: { status: string; statusChangedAt?: number | null }[]): number | null {
  const latest = list.reduce((max, s) => Math.max(max, lastMeaningfulChange(s) ?? 0), 0);
  return latest || null;
}

/** When the backend's status began. Its timestamp only counts while it matches the status. */
function knownStatus(m: MonitorPage): KnownStatus {
  return {
    status: m.status,
    statusChangedAt: m.statusChangedAt && m.statusChangedTo === m.status ? m.statusChangedAt : null,
    source: m.source,
  };
}

/** A monitor page with the live status laid over it. */
export function withLiveStatus(m: MonitorPage, live: LiveStatus | null | undefined): MonitorPage {
  const r = resolveStatus(knownStatus(m), live);
  return {
    ...m,
    status: r.status,
    statusChangedAt: r.statusChangedAt ?? undefined,
    statusChangedTo: r.statusChangedAt ? r.status : undefined,
    intervalSeconds: r.intervalSeconds,
    source: r.source,
  };
}

/** "every 5 minutes", "every minute", "every 15 seconds". Null when the interval is not known. */
export function checkedEvery(intervalSeconds: number | null | undefined): string | null {
  const s = Math.round(intervalSeconds ?? 0);
  if (s < 1) return null;
  const [n, unit] = s % 3600 === 0 ? [s / 3600, "hour"] : s % 60 === 0 ? [s / 60, "minute"] : [s, "second"];
  return n === 1 ? `every ${unit}` : `every ${n} ${unit}s`;
}
