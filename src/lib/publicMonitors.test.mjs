// Run with: npm test
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { hasUnlistedChange, isRecentDay, liveIncidents, loadPublicMonitor, recentOutages, statusSentence, unlistedNote } from "./publicMonitors.ts";

const MIN = 60_000;
const open = { id: "1", startedAt: 1000 * MIN, endedAt: null, durationMs: 40 * MIN, ongoing: true, probes: 8 };
const page = (status, at, incidents = [open]) => ({ status, statusChangedAt: at, statusChangedTo: status, incidents });

test("an outage still open in the snapshot ends at the recovery", () => {
  const [i] = liveIncidents(page("online", 1070 * MIN));
  assert.deepEqual([i.ongoing, i.endedAt, i.durationMs], [false, 1070 * MIN, 70 * MIN]);
});

test("a recovery far from the snapshot does not stretch the outage", () => {
  const [i] = liveIncidents(page("online", 3000 * MIN));
  assert.deepEqual([i.endedAt, i.durationMs], [1040 * MIN, 40 * MIN]);
});

test("an outage is ongoing only while the monitor is down", () => {
  assert.equal(liveIncidents(page("offline", 1000 * MIN))[0].ongoing, true);
  assert.equal(liveIncidents(page("maintenance", 1070 * MIN))[0].ongoing, false);
});

test("down but not in the hourly list yet", () => {
  assert.equal(hasUnlistedChange(page("offline", 1000 * MIN, [])), true);
  assert.equal(hasUnlistedChange(page("offline", 1000 * MIN)), false);
  assert.match(unlistedNote(page("offline", 1000 * MIN, []), "a.com"), /^a\.com is down right now, since .* not in the outage history yet/);
});

test("recovered, but the outage is not in the hourly list yet", () => {
  const recovered = (updatedAt, incidents) => ({ ...page("online", 1070 * MIN, incidents), updatedAt });
  assert.equal(hasUnlistedChange(recovered(1050 * MIN, [])), true);
  assert.match(unlistedNote(recovered(1050 * MIN, []), "a.com"), /^The status of a\.com changed at .* not in the outage history yet/);
  // The hourly job ran after the change: what it lists is complete.
  assert.equal(unlistedNote(recovered(1080 * MIN, []), "a.com"), null);
  // Still open in the snapshot, closed by the recovery: covered.
  assert.equal(hasUnlistedChange(recovered(1050 * MIN)), false);
  // An older outage covers nothing.
  assert.equal(hasUnlistedChange(recovered(1050 * MIN, [{ ...open, ongoing: false, startedAt: 10 * MIN, endedAt: 20 * MIN }])), true);
});

const NOW = Date.UTC(2027, 0, 2, 12);
const DAY = 24 * 60 * MIN;
const outage = (daysAgo, minutes = 30) => {
  const startedAt = NOW - daysAgo * DAY;
  return { id: String(startedAt), startedAt, endedAt: startedAt + minutes * MIN, durationMs: minutes * MIN, ongoing: false, probes: 5 };
};
const withHistory = (incidents, heartbeat = []) => ({ status: "online", incidents, heartbeat });
const days = (rows) => rows.map((r) => r.key ?? r.day);

test("an outage older than 90 days is not counted as recent, but stays listed", () => {
  const { windowDays, recent, earlier } = recentOutages(withHistory([outage(148), outage(91), outage(90), outage(3)]), NOW);
  assert.equal(windowDays, 90);
  assert.deepEqual(days(recent), ["2026-12-30", "2026-10-04"]);
  assert.deepEqual(days(earlier), ["2026-10-03", "2026-08-07"]);
});

test("an outage that ran into the window counts with the days inside it", () => {
  const { recent, earlier } = recentOutages(withHistory([outage(91, 24 * 60)]), NOW);
  assert.deepEqual([days(recent), days(earlier)], [["2026-10-04"], ["2026-10-03"]]);
});

test("without an exact outage in the window the daily history answers, for 60 days", () => {
  const today = Date.UTC(2027, 0, 2);
  const bar = (daysAgo) => ({ day: today - daysAgo * DAY, status: "offline", totalChecks: 24, uptimePercentage: 98, responseMs: null });
  const r = recentOutages(withHistory([outage(148)], [bar(61), bar(60), bar(5)]), NOW);
  assert.deepEqual([r.windowDays, days(r.recent), r.earlier.length], [60, [today - 5 * DAY, today - 60 * DAY], 1]);
  assert.equal(recentOutages(withHistory([]), NOW).windowDays, 90);
  assert.equal(recentOutages(withHistory(undefined), NOW).windowDays, 60);
});

test("only today and yesterday count as recent", () => {
  const now = Date.UTC(2026, 11, 22, 0, 5);
  assert.equal(isRecentDay(Date.UTC(2026, 11, 22), now), true);
  assert.equal(isRecentDay(Date.UTC(2026, 11, 21), now), true);
  assert.equal(isRecentDay(Date.UTC(2026, 11, 20), now), false);
  assert.equal(isRecentDay(Date.UTC(2026, 11, 23), now), false);
});

test("404 and 400 mean no such monitor, anything else unreadable throws", async (t) => {
  t.after(() => mock.restoreAll());
  const answer = (status, body) => mock.method(globalThis, "fetch", async () => new Response(body, { status }));
  for (const status of [404, 400]) {
    answer(status, "{}");
    assert.equal(await loadPublicMonitor("_"), null);
  }
  for (const [status, body] of [[500, "{}"], [429, "{}"], [200, "{}"], [200, "<html>"]]) {
    answer(status, body);
    await assert.rejects(loadPublicMonitor("a.com"));
  }
});

test("the status sentence, with and without a known time", () => {
  const at = Date.UTC(2026, 9, 21, 6, 10);
  assert.equal(statusSentence("a.com", "offline", at), "a.com has been down since 06:10 UTC on 21 Oct 2026");
  assert.equal(statusSentence("a.com", "maintenance", at), "a.com has been in maintenance since 06:10 UTC on 21 Oct 2026");
  assert.equal(statusSentence("a.com", "online", null), "a.com is up and running normally");
  assert.equal(statusSentence("a.com", "unknown", null), "a.com could not be verified at the last check");
});

test("a build waits out a backend that turns a burst away", async () => {
  const realFetch = globalThis.fetch;
  const realTimeout = globalThis.setTimeout;
  const waits = [];
  let calls = 0;
  globalThis.fetch = async () => (++calls < 5 ? new Response("", { status: 429 }) : Response.json({ monitor: { slug: "a.com" } }));
  globalThis.setTimeout = (fn, ms) => { waits.push(ms); return realTimeout(fn, 0); };
  process.env.NEXT_PHASE = "phase-production-build";
  try {
    assert.equal((await loadPublicMonitor("a.com")).slug, "a.com");
    assert.deepEqual(waits, [1000, 2000, 4000]);
    delete process.env.NEXT_PHASE;
    calls = 0;
    await assert.rejects(loadPublicMonitor("a.com"));
    assert.equal(calls, 2);
  } finally {
    delete process.env.NEXT_PHASE;
    globalThis.fetch = realFetch;
    globalThis.setTimeout = realTimeout;
  }
});
