// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPushAuth, planRefresh } from "./statusPush.ts";

test("only the exact secret passes, and no secret configured is its own answer", () => {
  assert.equal(checkPushAuth("Bearer abc", "abc"), "ok");
  assert.equal(checkPushAuth("Bearer abd", "abc"), "denied");
  assert.equal(checkPushAuth("abc", "abc"), "denied");
  assert.equal(checkPushAuth("", "abc"), "denied");
  assert.equal(checkPushAuth("Bearer ", ""), "not_configured");
  assert.equal(checkPushAuth("Bearer undefined", undefined), "not_configured");
  assert.equal(checkPushAuth("Bearer ", " \n"), "not_configured");
  assert.equal(checkPushAuth("Bearer abc", " abc\n"), "ok");
});

test("one hub change is enough, and slugs are expired once", () => {
  assert.deepEqual(planRefresh({ changes: [{ slug: "a.com", hub: false }, { slug: "b.com", hub: true }, { slug: "a.com" }] }), {
    slugs: ["a.com", "b.com"], hub: true, ignored: 0,
  });
  assert.equal(planRefresh({ changes: [{ slug: "a.com", hub: "yes" }] }).hub, false);
});

test("a bad slug is skipped without holding back the rest", () => {
  assert.deepEqual(planRefresh({ changes: [{ slug: "../x", hub: true }, null, { slug: "a.com", hub: false }] }), {
    slugs: ["a.com"], hub: false, ignored: 2,
  });
});

test("not a push", () => {
  for (const bad of [null, "x", {}, { slug: "a.com" }, { changes: [] }, { changes: [{ slug: "A B" }] }]) {
    assert.equal(planRefresh(bad), null);
  }
  const many = (n) => ({ changes: Array.from({ length: n }, (_, i) => ({ slug: `s${i}`, hub: false })) });
  assert.equal(planRefresh(many(50)).slugs.length, 50);
  assert.equal(planRefresh(many(51)), null);
});
