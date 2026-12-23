// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { namesOf } from "./links.ts";
import { observeSite, readPage, Run } from "./probe.ts";

// No network needed: these names and addresses never leave the machine.

test("a run stops asking the same domain, whatever the subdomain", () => {
  const run = new Run(60_000);
  const allowed = Array.from({ length: 20 }, (_, i) => run.mayAsk(`h${i}.victim.com`)).filter(Boolean).length;
  assert.equal(allowed, 12);
  assert.equal(run.mayAsk("someone-else.com"), true);
  assert.equal(namesOf("h1.victim.com").group, "victim.com");
});

test("a run that is out of time asks nobody", async () => {
  const run = new Run(0);
  assert.equal(run.mayAsk("a.com"), false);
  const seen = await observeSite("a.example", run);
  assert.equal(seen.main.kind, "fail");
  assert.equal(seen.main.reason, "limit");
});

test("a page address on another port is not read", async () => {
  assert.deepEqual(await readPage("http://127.0.0.1:9999/"), { ok: false, reason: "no-page" });
  assert.deepEqual(await readPage("http://127.0.0.1/"), { ok: false, reason: "no-page" });
});
