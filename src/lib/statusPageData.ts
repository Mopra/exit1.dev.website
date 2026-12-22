/**
 * Queries behind the /status pages: the backend's stats and history with the
 * runners' live status laid over them. Server only (node:https).
 *
 * The live feed is read with node:https and not fetch on purpose. Next tracks
 * fetch: an uncached one turns an ISR page into a per-request page, and a
 * cached one would hand a push the old status. A plain request does neither, so
 * the page stays static and every regeneration sees the status as it is then.
 */

import http from "node:http";
import https from "node:https";
import { cache } from "react";
import {
  liveFeedUrl,
  liveMonitorUrl,
  parseLiveFeed,
  parseLiveMonitor,
  resolveStatus,
  withLiveStatus,
  type LiveFeed,
  type LiveStatus,
} from "./liveStatus";
import {
  loadPublicMonitor,
  loadPublicMonitors,
  type MonitorIndexEntry,
  type MonitorPage,
} from "./publicMonitors";

const LIVE_TIMEOUT_MS = 2500;
const MAX_BODY_BYTES = 2_000_000;

/**
 * GET JSON outside Next's fetch cache. Null on any failure, a restarting runner
 * (503) and a rate limit (429) included: the caller falls back to the backend.
 */
function readUncachedJson(url: string): Promise<unknown> {
  return new Promise((resolve) => {
    const client = url.startsWith("http:") ? http : https;
    const signal = AbortSignal.timeout(LIVE_TIMEOUT_MS); // covers the whole exchange, body included
    const req = client.get(url, { signal, headers: { Accept: "application/json" } }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        resolve(null);
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) req.destroy(new Error("live feed too large"));
        else chunks.push(chunk);
      });
      res.on("error", () => resolve(null));
      res.on("end", () => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        } catch {
          resolve(null);
        }
      });
    });
    req.on("error", () => resolve(null));
  });
}

async function readLiveFeed(): Promise<LiveFeed | null> {
  return parseLiveFeed(await readUncachedJson(liveFeedUrl()));
}

const isBuild = process.env.NEXT_PHASE === "phase-production-build";
let buildFeed: Promise<LiveFeed | null> | null = null;

/** A build renders every page at once, so there it is one feed read per worker, not 600 small ones. */
async function readLiveMonitor(slug: string): Promise<LiveStatus | null> {
  if (isBuild) {
    buildFeed ??= readLiveFeed();
    return (await buildFeed)?.monitors[slug] ?? null;
  }
  return parseLiveMonitor(await readUncachedJson(liveMonitorUrl(slug)));
}

/**
 * One monitor for its status page, its outage pages and their metadata (one
 * read per render through React's cache). Null only when the monitor does not
 * exist. Throws when the backend cannot be read, so that a hiccup is retried
 * and never stored as a 404 for the page's whole revalidation window.
 */
export const getStatusMonitor = cache(async (slug: string, revalidate?: number): Promise<MonitorPage | null> => {
  const [monitor, live] = await Promise.all([loadPublicMonitor(slug, revalidate), readLiveMonitor(slug)]);
  return monitor && withLiveStatus(monitor, live);
});

export type StatusIndexEntry = MonitorIndexEntry & { statusChangedAt: number | null };

/**
 * Every public monitor with its live status, for the hub and the sitemap.
 * Throws when the backend cannot be read (see loadPublicMonitors).
 */
export async function getStatusIndex(): Promise<StatusIndexEntry[]> {
  const [monitors, feed] = await Promise.all([loadPublicMonitors(), readLiveFeed()]);
  return monitors.map((m) => {
    const { status, statusChangedAt } = resolveStatus({ status: m.status, statusChangedAt: null }, feed?.monitors[m.slug]);
    return { ...m, status, statusChangedAt };
  });
}
