// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { canRender } from "./statusBackendCheck.ts";

const GOOD = { monitor: [200, { monitor: {} }], list: [200, { monitors: [{}] }] };

function backend(overrides = {}) {
  const answers = { ...GOOD, ...overrides };
  const urls = [];
  const get = async (url) => {
    urls.push(url);
    const answer = answers[url.includes("/monitors") ? "list" : "monitor"];
    if (answer instanceof Error) throw answer;
    return new Response(typeof answer[1] === "string" ? answer[1] : JSON.stringify(answer[1]), { status: answer[0] });
  };
  return { get, urls };
}
const check = (overrides, hub = true) => canRender("https://api", "a.com", hub, backend(overrides).get);

test("a readable backend passes, and the list is only read for the hub", async () => {
  assert.equal(await check(), true);
  const b = backend({ list: [500, {}] });
  assert.equal(await canRender("https://api", "a.com", false, b.get), true);
  assert.equal(b.urls.length, 1);
});

test("a removed slug is an answer, not a failure", async () => {
  assert.equal(await check({ monitor: [404, {}] }), true);
});

test("a failing, empty or unreadable backend does not pass", async () => {
  for (const bad of [
    { monitor: [500, {}] },
    { monitor: [200, {}] },
    { monitor: [200, "<html>"] },
    { monitor: new Error("timeout") },
    { list: [500, {}] },
    { list: [200, { monitors: [] }] },
    { list: new Error("timeout") },
  ]) {
    assert.equal(await check(bad), false, JSON.stringify(bad));
  }
});
