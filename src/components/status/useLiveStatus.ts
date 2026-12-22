"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  liveFeedUrl,
  liveMonitorUrl,
  parseLiveFeed,
  parseLiveMonitor,
  resolveStatus,
  type LiveFeed,
  type ResolvedStatus,
} from "@/lib/liveStatus";
import type { StatusSnapshot } from "@/lib/publicMonitors";
import { createVisiblePoller, type Poller } from "@/lib/visiblePoller";

// The page HTML is right as of the last push. This keeps an open tab right: it
// reads the runners' live feed on load and once a minute while the tab is
// visible. The browser asks the runner directly, so none of it touches Vercel.

const POLL_MS = 60_000;
const TIMEOUT_MS = 10_000;

// One poller per URL, shared by every component on the page that asks.
const pollers = new Map<string, Poller<unknown>>();

function pollerFor<T>(url: string, parse: (raw: unknown) => T | null): Poller<T> {
  let poller = pollers.get(url) as Poller<T> | undefined;
  if (!poller) {
    poller = createVisiblePoller<T>({
      load: async () => {
        // no-cache asks every time, but an unchanged feed is an empty 304.
        const res = await fetch(url, { cache: "no-cache", signal: AbortSignal.timeout(TIMEOUT_MS) });
        return res.ok ? parse(await res.json()) : null;
      },
      intervalMs: POLL_MS,
      isVisible: () => document.visibilityState === "visible",
      onVisibilityChange: (listener) => {
        document.addEventListener("visibilitychange", listener);
        return () => document.removeEventListener("visibilitychange", listener);
      },
    });
    pollers.set(url, poller);
  }
  return poller;
}

const nothing = () => null;
const noSubscription = () => () => {};

/** Null on the server and during hydration, so the first client render equals the HTML. */
function useLiveJson<T>(url: string | null, parse: (raw: unknown) => T | null): T | null {
  const subscribe = useCallback(
    (listener: () => void) => (url ? pollerFor(url, parse).subscribe(listener) : noSubscription()),
    [url, parse],
  );
  const get = useCallback(() => (url ? pollerFor(url, parse).get() : null), [url, parse]);
  return useSyncExternalStore(subscribe, get, nothing);
}

/** The server's snapshot with the live status over it. */
export function useLiveStatus(initial: StatusSnapshot): StatusSnapshot & ResolvedStatus {
  const live = useLiveJson(liveMonitorUrl(initial.slug), parseLiveMonitor);
  return { ...initial, ...resolveStatus(initial, live) };
}

/** The feed with every monitor, for the hub. */
export function useLiveFeed(enabled: boolean): LiveFeed | null {
  return useLiveJson(enabled ? liveFeedUrl() : null, parseLiveFeed);
}
