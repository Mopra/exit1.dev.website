// Run with: npm test  (node --test, Node 22.18+ strips the TypeScript types)
import assert from "node:assert/strict";
import http from "node:http";
import { after, before, test } from "node:test";
import zlib from "node:zlib";
import {
  assertPublicHost,
  blockedPeerError,
  createDeadline,
  guardedFetch,
  isBlockedAddressError,
  reservedAddressReason,
  resolvePublicAddress,
  setSsrfGuardExemptionForTests,
  withSsrfGuard,
} from "./ssrfGuard.ts";

const BLOCKED = [
  "127.0.0.1", "127.255.255.254", "0.0.0.0", "0.1.2.3", "10.0.0.1", "172.16.0.1", "172.31.255.255",
  "192.168.1.1", "169.254.169.254", "100.64.0.1", "100.127.255.255", "198.18.0.1", "224.0.0.1",
  "255.255.255.255", "::", "::1", "[::1]", "::ffff:127.0.0.1", "::ffff:7f00:1", "::ffff:10.0.0.1",
  "64:ff9b::7f00:1", "fc00::1", "fd12:3456::1", "fe80::1", "fe80::1%eth0", "ff02::1",
  "2002:7f00:1::1", "2001:db8::1", "2001:0:1::1", "not-an-ip",
];
const PUBLIC = ["1.1.1.1", "8.8.8.8", "172.32.0.1", "100.128.0.1", "2606:4700:4700::1111", "2002:808:808::1"];

test("private, local and reserved addresses are blocked", () => {
  for (const ip of BLOCKED) assert.ok(reservedAddressReason(ip), `${ip} should be blocked`);
});

test("public addresses pass", () => {
  for (const ip of PUBLIC) assert.equal(reservedAddressReason(ip), undefined, `${ip} should pass`);
});

test("assertPublicHost judges IP literals and lets hostnames through", () => {
  assert.throws(() => assertPublicHost("[::ffff:7f00:1]"), isBlockedAddressError);
  assert.throws(() => assertPublicHost("169.254.169.254"), isBlockedAddressError);
  assert.doesNotThrow(() => assertPublicHost("example.com"));
  assert.doesNotThrow(() => assertPublicHost("1.1.1.1"));
});

test("a dual-stack peer address is unwrapped before judging", () => {
  assert.ok(blockedPeerError("x.test", "::ffff:127.0.0.1"));
  assert.equal(blockedPeerError("x.test", "::ffff:1.1.1.1"), undefined);
});

test("guarded lookup drops private answers and fails when none are left", async () => {
  const fake = (answers) => withSsrfGuard((_h, _o, cb) => cb(null, answers));
  const mixed = await resolvePublicAddress("x.test", 0, fake([
    { address: "10.0.0.1", family: 4 },
    { address: "1.1.1.1", family: 4 },
  ]));
  assert.equal(mixed.address, "1.1.1.1");
  await assert.rejects(
    resolvePublicAddress("x.test", 0, fake([{ address: "127.0.0.1", family: 4 }])),
    isBlockedAddressError,
  );
});

test("a failed lookup fails closed", async () => {
  const failing = withSsrfGuard((_h, _o, cb) => cb(Object.assign(new Error("ENOTFOUND"), { code: "ENOTFOUND" }), ""));
  await assert.rejects(resolvePublicAddress("x.test", 0, failing), /ENOTFOUND/);
  const empty = withSsrfGuard((_h, _o, cb) => cb(null, []));
  await assert.rejects(resolvePublicAddress("x.test", 0, empty), /ENOTFOUND/);
});

test("odd IPv4 spellings are judged by what they resolve to", async () => {
  // Node does not treat these as IP literals; a resolver that reads them as
  // loopback (glibc does) must still be refused.
  const glibcLike = withSsrfGuard((_h, _o, cb) => cb(null, [{ address: "127.0.0.1", family: 4 }]));
  for (const host of ["0177.0.0.1", "0x7f.0.0.1", "2130706433"]) {
    await assert.rejects(resolvePublicAddress(host, 0, glibcLike), isBlockedAddressError);
  }
});

test("guardedFetch refuses loopback, metadata and non-http URLs", async () => {
  await assert.rejects(guardedFetch("http://127.0.0.1:1/"), isBlockedAddressError);
  await assert.rejects(guardedFetch("http://[::1]:1/"), isBlockedAddressError);
  await assert.rejects(guardedFetch("http://[::ffff:7f00:1]:1/"), isBlockedAddressError);
  await assert.rejects(guardedFetch("http://169.254.169.254/latest/meta-data/"), isBlockedAddressError);
  await assert.rejects(guardedFetch("http://0177.0.0.1:1/"), isBlockedAddressError); // URL parser makes it 127.0.0.1
  await assert.rejects(guardedFetch("http://localhost:1/"), isBlockedAddressError);
  await assert.rejects(guardedFetch("file:///etc/passwd"), /Only HTTP and HTTPS/);
});

// A local server stands in for a public site. Port-scoped exemption: only
// 127.0.0.2 counts as "public", so a redirect to 127.0.0.1 must still fail.
let server;
let base;
before(async () => {
  server = http.createServer((req, res) => {
    if (req.url === "/to-internal") {
      res.writeHead(302, { Location: `http://127.0.0.1:${server.address().port}/secret` });
      return res.end();
    }
    if (req.url === "/hop") {
      res.writeHead(302, { Location: "/gzip" });
      return res.end();
    }
    if (req.url === "/gzip") {
      res.writeHead(200, { "Content-Type": "text/html", "Content-Encoding": "gzip" });
      return res.end(zlib.gzipSync("<title>hello</title>"));
    }
    if (req.url === "/big") {
      res.writeHead(200, { "Content-Type": "text/plain" });
      return res.end("x".repeat(100000));
    }
    if (req.url === "/slow") return; // never answers
    if (req.url === "/stream") {
      // Answers at once, then keeps the body open (an event stream).
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write("data: first\n\n");
      return;
    }
    if (req.url === "/bomb") {
      res.writeHead(200, { "Content-Type": "text/html", "Content-Encoding": "gzip" });
      return res.end(zlib.gzipSync("<title>t</title>" + "a".repeat(5 * 1024 * 1024)));
    }
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("secret");
  });
  await new Promise((resolve) => server.listen(0, "0.0.0.0", resolve));
  base = `http://127.0.0.2:${server.address().port}`;
  setSsrfGuardExemptionForTests((ip) => ip === "127.0.0.2");
});
after(() => {
  setSsrfGuardExemptionForTests(undefined);
  server.close();
});

test("guardedFetch returns a redirect instead of following it", async () => {
  const res = await guardedFetch(`${base}/to-internal`);
  assert.equal(res.status, 302);
  assert.match(res.headers.get("location"), /127\.0\.0\.1/);
});

test("a redirect to an internal address is refused on the next hop", async () => {
  await assert.rejects(guardedFetch(`${base}/to-internal`, { maxRedirects: 3 }), isBlockedAddressError);
  const first = await guardedFetch(`${base}/to-internal`);
  await assert.rejects(guardedFetch(new URL(first.headers.get("location"), base)), isBlockedAddressError);
});

test("redirects are followed when asked, and gzip bodies are decoded", async () => {
  const res = await guardedFetch(`${base}/hop`, { maxRedirects: 2 });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-encoding"), "gzip");
  assert.equal(await res.text(), "<title>hello</title>");
  assert.equal(res.remoteAddress, "127.0.0.2");
});

test("the body is capped", async () => {
  const res = await guardedFetch(`${base}/big`, { maxBodyBytes: 1000 });
  assert.equal((await res.text()).length, 1000);
});

test("timeouts and the shared deadline are enforced", async () => {
  const started = Date.now();
  await assert.rejects(guardedFetch(`${base}/slow`, { timeoutMs: 200 }), { name: "AbortError" });
  await assert.rejects(
    guardedFetch(`${base}/slow`, { timeoutMs: 15000, deadline: createDeadline(200) }),
    { name: "AbortError" },
  );
  assert.ok(Date.now() - started < 3000);
  const spent = createDeadline(0);
  await assert.rejects(guardedFetch(`${base}/gzip`, { deadline: spent }), { name: "AbortError" });
});

test("a body still streaming at the deadline is a response, not a timeout", async () => {
  const res = await guardedFetch(`${base}/stream`, { timeoutMs: 400 });
  assert.equal(res.status, 200);
  assert.equal(res.bodyTruncated, true);
  assert.match(await res.text(), /data: first/);
  assert.ok(res.ttfbMs < 300, `ttfb ${res.ttfbMs} should be the header time`);
  assert.ok(res.totalMs >= 350, `total ${res.totalMs} should run to the deadline`);
});

test("no response headers before the deadline is still a timeout", async () => {
  await assert.rejects(guardedFetch(`${base}/slow`, { timeoutMs: 200 }), { name: "AbortError" });
});

test("a body that inflates past the cap keeps its first bytes", async () => {
  const res = await guardedFetch(`${base}/bomb`, { maxBodyBytes: 4096 });
  const text = await res.text();
  assert.equal(text.length, 4096);
  assert.ok(text.startsWith("<title>t</title>"));
});

test("complete bodies are not marked truncated", async () => {
  const res = await guardedFetch(`${base}/gzip`);
  assert.equal(res.bodyTruncated, false);
});
