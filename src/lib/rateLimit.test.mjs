// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { rateLimitKeyForIp } from "./rateLimitKey.ts";

test("IPv4 is keyed per address", () => {
  assert.equal(rateLimitKeyForIp("203.0.113.7"), "203.0.113.7");
  assert.equal(rateLimitKeyForIp("::ffff:203.0.113.7"), "203.0.113.7");
});

test("IPv6 is keyed per /64", () => {
  const a = rateLimitKeyForIp("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
  assert.equal(a, "2001:db8:1:2::/64");
  assert.equal(rateLimitKeyForIp("2001:0db8:0001:0002::1"), a);
  assert.equal(rateLimitKeyForIp("[2001:db8:1:2::ffff]"), a);
  assert.notEqual(rateLimitKeyForIp("2001:db8:1:3::1"), a);
  assert.equal(rateLimitKeyForIp("2606:4700::1111"), "2606:4700:0:0::/64");
});

test("anything unparseable is kept as its own key", () => {
  assert.equal(rateLimitKeyForIp("unknown"), "unknown");
});
