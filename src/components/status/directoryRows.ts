/**
 * The directory's rows as they travel from the server to the browser. With 600
 * monitors every field name and every derivable value is paid 600 times, in the
 * HTML and in each ISR write, so a row is a tuple without either.
 */

import type { ResolvedStatus } from "@/lib/liveStatus";
import { classifyType, displayName, type MonitorIndexEntry } from "@/lib/publicMonitors";

/** [slug, status, 30-day uptime, status changed at (0 = not known), is API, host when not the slug, name when not the host] */
export type PackedRow = [string, string, number | null, number, 0 | 1, string?, string?];

export type DirectoryRow = {
  slug: string;
  host: string;
  name: string;
  status: string;
  statusChangedAt: number | null;
  uptime30d: number | null;
  isApi: boolean;
  /** 0 until the live feed is read. */
  lastChecked: number;
};

export function packRow(m: MonitorIndexEntry & { statusChangedAt?: number | null }): PackedRow {
  const row: PackedRow = [m.slug, m.status, m.uptime30d, m.statusChangedAt ?? 0, classifyType(m.type) === "api" ? 1 : 0];
  const name = displayName(m);
  if (name !== m.host) row.push(m.host, name);
  else if (m.host !== m.slug) row.push(m.host);
  return row;
}

export function unpackRow([slug, status, uptime30d, changedAt, isApi, host = slug, name = host]: PackedRow): DirectoryRow {
  return { slug, host, name, status, statusChangedAt: changedAt || null, uptime30d, isApi: isApi === 1, lastChecked: 0 };
}

export function withLive(row: DirectoryRow, live: ResolvedStatus): DirectoryRow {
  return { ...row, status: live.status, statusChangedAt: live.statusChangedAt, lastChecked: live.lastChecked ?? 0 };
}

/** "https://www.github.com/login" and "GitHub.com" both find github.com. */
export function normalizeQuery(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
}
