// Run with: npm test
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { createVisiblePoller } from "./visiblePoller.ts";

const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

function setup() {
  mock.timers.enable({ apis: ["setTimeout", "Date"], now: 1_000_000 });
  const s = { visible: true, calls: 0, answers: [], onChange: null };
  const poller = createVisiblePoller({
    load: async () => { s.calls++; const a = s.answers.shift(); if (a instanceof Error) throw a; return a ?? null; },
    intervalMs: 60_000,
    isVisible: () => s.visible,
    onVisibilityChange: (l) => { s.onChange = l; return () => { s.onChange = null; }; },
  });
  return { s, poller };
}

test("reads at once, then every interval, and keeps the value on failure", async (t) => {
  t.after(() => mock.timers.reset());
  const { s, poller } = setup();
  s.answers = ["a", new Error("503"), null, "b"];
  let changes = 0;
  const stop = poller.subscribe(() => changes++);
  await settle();
  assert.deepEqual([s.calls, poller.get()], [1, "a"]);
  for (const [calls, value] of [[2, "a"], [3, "a"], [4, "b"]]) {
    mock.timers.tick(60_000);
    await settle();
    assert.deepEqual([s.calls, poller.get()], [calls, value]);
  }
  assert.equal(changes, 2);
  stop();
  mock.timers.tick(600_000);
  assert.equal(s.calls, 4);
  assert.equal(s.onChange, null);
});

test("a hidden tab does not poll, and coming back late reads right away", async (t) => {
  t.after(() => mock.timers.reset());
  const { s, poller } = setup();
  poller.subscribe(() => {});
  poller.subscribe(() => {}); // a second listener shares the read
  await settle();
  assert.equal(s.calls, 1);
  s.visible = false;
  s.onChange();
  mock.timers.tick(300_000);
  await settle();
  assert.equal(s.calls, 1);
  s.visible = true;
  s.onChange();
  mock.timers.tick(0);
  await settle();
  assert.equal(s.calls, 2);
});
