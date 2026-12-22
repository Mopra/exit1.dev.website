// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkedEvery,
  lastMeaningfulChange,
  latestChange,
  parseLiveFeed,
  parseLiveMonitor,
  resolveStatus,
  withLiveStatus,
} from "./liveStatus.ts";

const live = (o = {}) => ({ status: "offline", lastChecked: 900, statusChangedAt: 800, intervalSeconds: 300, ...o });
const known = (status, statusChangedAt) => ({ status, statusChangedAt });

test("a malformed feed is no feed", () => {
  for (const bad of [null, "x", [], {}, { monitors: {} }, { generatedAt: 1, monitors: {} }, { generatedAt: 1, monitors: { a: { status: "UP" } } }]) {
    assert.equal(parseLiveFeed(bad), null);
  }
  assert.equal(parseLiveMonitor({ status: "online" }), null);
});

test("one bad entry does not cost the others", () => {
  const feed = parseLiveFeed({ generatedAt: 5, monitors: { a: live(), b: { status: 3 }, c: live({ statusChangedAt: "soon" }) } });
  assert.deepEqual(Object.keys(feed.monitors), ["a", "c"]);
  assert.equal(feed.monitors.c.statusChangedAt, null);
  assert.equal(feed.monitors.toString, undefined);
});

test("a newer live status replaces the known one", () => {
  assert.deepEqual(resolveStatus(known("online", 100), live()), {
    status: "offline", statusChangedAt: 800, intervalSeconds: 300, lastChecked: 900, source: undefined,
  });
});

test("an older live change never replaces a newer known one, nor lends it its check time", () => {
  const r = resolveStatus(known("online", 850), live({ lastChecked: 840 }));
  assert.equal(r.status, "online");
  assert.equal(r.statusChangedAt, 850);
  assert.equal(r.lastChecked, null);
  // Same status, seconds apart: keep the known time, take the check time.
  assert.deepEqual(resolveStatus(known("offline", 850), live()), {
    status: "offline", statusChangedAt: 850, intervalSeconds: 300, lastChecked: 900, source: undefined,
  });
});

test("a different live status checked after the known change wins, even with an older change time", () => {
  assert.deepEqual(resolveStatus(known("online", 850), live()), {
    status: "offline", statusChangedAt: 800, intervalSeconds: 300, lastChecked: 900, source: undefined,
  });
});

test("timestamps more than a day ahead are not believed", () => {
  const now = 1_797_931_000_000;
  const day = 86_400_000;
  const entry = (at) => parseLiveMonitor({ ...live({ statusChangedAt: at, lastChecked: at }), generatedAt: now }, now);
  assert.equal(entry(now + day).statusChangedAt, now + day);
  assert.equal(entry(now + day + 1).statusChangedAt, null);
  assert.equal(entry(now + day + 1).lastChecked, null);
  assert.equal(parseLiveFeed({ generatedAt: now + 2 * day, monitors: { a: live() } }, now), null);
});

test("the feed's source replaces the page's, and its absence changes nothing", () => {
  const page = { status: "online", source: "direct" };
  const parsed = (source) => parseLiveMonitor({ ...live(), generatedAt: 1, source });
  assert.equal(withLiveStatus(page, parsed("vendor_status")).source, "vendor_status");
  assert.equal(withLiveStatus({ ...page, source: "vendor_status" }, parsed("probe")).source, "direct");
  assert.equal(withLiveStatus({ ...page, source: "vendor_status" }, parsed(undefined)).source, "vendor_status");
  assert.equal(withLiveStatus(page, parsed("else")).source, "direct");
});

test("a live status without a change time", () => {
  assert.equal(resolveStatus(known("online", null), live({ statusChangedAt: null })).status, "offline");
  assert.equal(resolveStatus(known("online", 850), live({ statusChangedAt: null })).status, "offline"); // checked at 900
  assert.equal(resolveStatus(known("online", 950), live({ statusChangedAt: null })).status, "online");
  assert.equal(resolveStatus(known("offline", 850), live({ statusChangedAt: null })).statusChangedAt, 850);
});

test("no feed keeps what is known and claims no check time", () => {
  assert.deepEqual(resolveStatus(known("online", 100), null), {
    status: "online", statusChangedAt: 100, intervalSeconds: null, lastChecked: null, source: undefined,
  });
});

test("the backend's timestamp only counts for the status it was written for", () => {
  const page = { status: "online", statusChangedAt: 850, statusChangedTo: "offline" };
  assert.equal(withLiveStatus(page, null).statusChangedAt, undefined);
  const merged = withLiveStatus(page, live());
  assert.deepEqual([merged.status, merged.statusChangedAt, merged.statusChangedTo], ["offline", 800, "offline"]);
});

test("unknown carries no date, maintenance does", () => {
  assert.equal(lastMeaningfulChange({ status: "unknown", statusChangedAt: 5 }), null);
  assert.equal(lastMeaningfulChange({ status: "maintenance", statusChangedAt: 5 }), 5);
  assert.equal(latestChange([known("unknown", 9), known("online", 5), known("online", null)]), 5);
  assert.equal(latestChange([known("online", null)]), null);
});

test("the interval reads as it is", () => {
  assert.equal(checkedEvery(300), "every 5 minutes");
  assert.equal(checkedEvery(60), "every minute");
  assert.equal(checkedEvery(15), "every 15 seconds");
  assert.equal(checkedEvery(3600), "every hour");
  assert.equal(checkedEvery(null), null);
});
