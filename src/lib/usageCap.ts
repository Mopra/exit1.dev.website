import { createHash } from "node:crypto";
import { getCache } from "@vercel/functions";

/**
 * Counters shared by every running copy of a route, on top of the counters in
 * memory (rateLimit.ts), which each copy keeps for itself.
 *
 * They live in Vercel's Runtime Cache: one read and one write per count. Two
 * requests in the same instant can count as one, so treat a cap as "about
 * this many". When the cache cannot be reached the request goes on, and the
 * counters in memory still hold.
 */
export interface Cap {
  /** What is counted, e.g. "client-sites:day". */
  name: string;
  limit: number;
  windowSeconds: number;
  /** A visitor's key, for a cap per visitor. Only its hash is kept. */
  visitor?: string;
}

// The highest count this copy has seen per key. A cache read that fails gives
// nothing back, and must not start the count over.
const highest = new Map<string, number>();

function remember(key: string, count: number): void {
  if (highest.size > 5000) highest.clear();
  highest.set(key, count);
}

/** The first cap that is used up, or null when the request may go on. */
export async function takeFromCaps(caps: Cap[], now = Date.now()): Promise<Cap | null> {
  try {
    const cache = getCache({ namespace: "usage-cap" });
    const entries = caps.map((cap) => {
      const who = cap.visitor ? `:${createHash("sha256").update(cap.visitor).digest("hex").slice(0, 24)}` : "";
      return { cap, key: `${cap.name}${who}:${Math.floor(now / 1000 / cap.windowSeconds)}` };
    });
    const counts = await Promise.all(entries.map(async ({ key }) => Math.max(Number(await cache.get(key)) || 0, highest.get(key) ?? 0)));
    const full = entries.findIndex(({ cap }, i) => counts[i] >= cap.limit);
    if (full !== -1) return entries[full].cap;
    entries.forEach(({ key }, i) => remember(key, counts[i] + 1));
    await Promise.all(entries.map(({ cap, key }, i) => cache.set(key, counts[i] + 1, { ttl: cap.windowSeconds })));
    return null;
  } catch (err) {
    console.warn("usage cap: cache not reachable", err);
    return null;
  }
}
