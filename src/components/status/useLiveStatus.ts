"use client";

import { useEffect, useState } from "react";
import { API_BASE, type StatusSnapshot } from "@/lib/publicMonitors";

// The page is ISR: a visit to a page nobody opened for hours is served the old
// render first, with a "last checked" time that old. This re-reads the status
// once on load from the public endpoint the page was built from, so the state
// and the time on screen are current.
//
// Cost: the endpoint is cached at the CDN for 60 s and in the function for
// longer, and the call is skipped while the render is younger than the hourly
// backend refresh (nothing newer can exist: a status change re-renders the
// page through /api/status-refresh). So it is at most about one extra cached
// GET per page per hour, on pages that were stale anyway.

type LiveFields = Pick<
  StatusSnapshot,
  "status" | "lastChecked" | "updatedAt" | "statusChangedAt" | "statusChangedTo"
>;

const REFRESH_INTERVAL_MS = 60 * 60 * 1000;

// One request per slug per page view, shared by every component that asks.
const inflight = new Map<string, Promise<LiveFields | null>>();

function fetchLive(slug: string): Promise<LiveFields | null> {
  let p = inflight.get(slug);
  if (!p) {
    p = fetch(`${API_BASE}/v1/public/monitor?slug=${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? (res.json() as Promise<{ monitor?: LiveFields }>) : null))
      .then((json) => {
        const m = json?.monitor;
        if (!m || typeof m.status !== "string" || typeof m.updatedAt !== "number") return null;
        return {
          status: m.status,
          lastChecked: m.lastChecked,
          updatedAt: m.updatedAt,
          statusChangedAt: m.statusChangedAt,
          statusChangedTo: m.statusChangedTo,
        };
      })
      .catch(() => null);
    inflight.set(slug, p);
  }
  return p;
}

/** The server snapshot, replaced by the endpoint's newer status once it is read. */
export function useLiveStatus(initial: StatusSnapshot): StatusSnapshot {
  const [live, setLive] = useState<LiveFields | null>(null);
  const { slug, updatedAt } = initial;

  useEffect(() => {
    if (Date.now() - (updatedAt || 0) < REFRESH_INTERVAL_MS) return;
    let active = true;
    fetchLive(slug).then((m) => {
      if (active && m && m.updatedAt > (updatedAt || 0)) setLive(m);
    });
    return () => {
      active = false;
    };
  }, [slug, updatedAt]);

  return live && live.updatedAt > (updatedAt || 0) ? { ...initial, ...live } : initial;
}
