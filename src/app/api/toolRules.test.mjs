// Rules behind the free tools. Run with:
//   node --test src/app/api/toolRules.test.mjs
// No network needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyStatus, methodAfterRedirect, requestHeaders } from "./api-status-check/rules.ts";
import { computeStats, gradePing, isRefused, parsePingTarget } from "./ping-test/rules.ts";
import { coversHost, inspectCertificate, judgeKey } from "./ssl-check/certificate.ts";
import { gradeSsl } from "./ssl-check/grade.ts";
import { connectErrorText } from "./uptime-check/connectError.ts";
import { describeOutcome } from "../tools/uptime-checker/outcome.ts";
import { categoryGrade, computeOverallGrade, gradeResponse, gradeSsl as gradeUptimeSsl } from "./uptime-check/grading.ts";

const DAY = 86_400_000;
const NOW = Date.parse("2027-01-02T12:00:00Z");

const cert = (over = {}) => ({
  subject: { CN: "example.com" },
  issuer: { O: "Test CA", CN: "Test CA 1" },
  subjectaltname: "DNS:example.com, DNS:*.example.com",
  valid_from: new Date(NOW - 10 * DAY).toUTCString(),
  valid_to: new Date(NOW + 80 * DAY).toUTCString(),
  bits: 256,
  asn1Curve: "prime256v1",
  ...over,
});
const inspect = (over, context) => inspectCertificate(cert(over), { hostname: "example.com", now: NOW, ...context });
const codes = (report) => report.problems.map((p) => p.code);

test("a 256-bit EC key is strong, a 256-bit RSA key is broken", () => {
  assert.equal(judgeKey({ type: "ec", bits: 256 }).level, "strong");
  assert.equal(judgeKey({ bits: 256, curve: "prime256v1" }).level, "strong");
  assert.equal(judgeKey({ type: "ec", bits: 384 }).level, "strong");
  assert.equal(judgeKey({ type: "ec", bits: 192 }).level, "weak");
  assert.equal(judgeKey({ type: "ed25519" }).level, "strong");
  assert.equal(judgeKey({ type: "rsa", bits: 256 }).level, "broken");
  assert.equal(judgeKey({ type: "rsa", bits: 1024 }).level, "weak");
  assert.equal(judgeKey({ type: "rsa", bits: 2048 }).level, "strong");
  assert.equal(judgeKey({}), undefined);
});

test("a wildcard covers one label and never the bare domain", () => {
  const wild = cert({ subjectaltname: "DNS:*.example.com" });
  assert.equal(coversHost("www.example.com", wild), true);
  assert.equal(coversHost("WWW.Example.com.", wild), true);
  assert.equal(coversHost("example.com", wild), false);
  assert.equal(coversHost("v1.api.example.com", wild), false);
  assert.equal(coversHost("notexample.com", wild), false);
});

test("the common name alone covers nothing, and an address needs its own entry", () => {
  assert.equal(coversHost("example.com", cert({ subjectaltname: undefined })), false);
  assert.equal(coversHost("1.1.1.1", cert({ subjectaltname: "DNS:one.one, IP Address:1.1.1.1" })), true);
  assert.equal(coversHost("1.0.0.1", cert({ subjectaltname: "DNS:one.one, IP Address:1.1.1.1" })), false);
});

test("a good certificate is valid", () => {
  const report = inspect();
  assert.equal(report.valid, true);
  assert.equal(report.chainTrusted, true);
  assert.equal(report.daysUntilExpiry, 80);
});

test("expired, not yet valid, wrong host, self-signed and incomplete chain are all invalid", () => {
  const expired = inspect({ valid_to: new Date(NOW - 3.5 * DAY).toUTCString() }, { authError: "CERT_HAS_EXPIRED" });
  assert.deepEqual(codes(expired), ["expired"]);
  assert.match(expired.problems[0].message, /expired 3 days ago/);

  const early = inspect({ valid_from: new Date(NOW + 2 * DAY).toUTCString() }, { authError: "CERT_NOT_YET_VALID" });
  assert.deepEqual(codes(early), ["not_yet_valid"]);
  assert.doesNotMatch(early.problems[0].message, /expired/);

  const host = inspect({}, { hostname: "other.org", authError: "ERR_TLS_CERT_ALTNAME_INVALID" });
  assert.deepEqual(codes(host), ["wrong_host"]);
  assert.equal(host.chainTrusted, true);

  const self = inspect({ issuer: { CN: "example.com" } }, { authError: "DEPTH_ZERO_SELF_SIGNED_CERT" });
  assert.deepEqual(codes(self), ["self_signed"]);

  const chain = inspect({}, { authError: "UNABLE_TO_VERIFY_LEAF_SIGNATURE" });
  assert.deepEqual(codes(chain), ["incomplete_chain"]);
  assert.equal(chain.chainTrusted, false);

  for (const report of [expired, early, host, self, chain]) assert.equal(report.valid, false);
});

test("every problem is listed, also when OpenSSL names only the first", () => {
  const report = inspect(
    { issuer: { CN: "example.com" }, valid_to: new Date(NOW - DAY * 2).toUTCString() },
    { hostname: "other.org", authError: "CERT_HAS_EXPIRED" },
  );
  assert.deepEqual(codes(report), ["expired", "wrong_host", "self_signed"]);
});

test("an expired intermediate and an unknown error still make it invalid", () => {
  assert.deepEqual(codes(inspect({}, { authError: "CERT_HAS_EXPIRED" })), ["chain_date"]);
  assert.deepEqual(codes(inspect({}, { authError: "SOMETHING_NEW" })), ["untrusted"]);
});

test("SSL grade: modern EC site is A+, an invalid one is F", () => {
  const good = { valid: true, problems: [], protocol: "TLSv1.3", key: { type: "ec", bits: 256 }, hsts: true, daysUntilExpiry: 80 };
  assert.equal(gradeSsl(good).grade, "A+");
  assert.equal(gradeSsl({ ...good, protocol: "TLSv1.2", hsts: false }).grade, "A");
  assert.equal(gradeSsl({ ...good, key: { type: "rsa", bits: 1024 } }).grade, "B");
  assert.deepEqual(gradeSsl({ ...good, valid: false, problems: ["why"] }), { grade: "F", reasons: ["why"] });
  // Not asked is not the same as switched off.
  assert.ok(!gradeSsl({ ...good, hsts: undefined }).reasons.some((r) => r.includes("HSTS")));
});

test("uptime: a site that is down is always an F", () => {
  const perfect = Array.from({ length: 7 }, () => categoryGrade(100, []));
  assert.deepEqual(computeOverallGrade(perfect, true), { grade: "A+", score: 100 });
  assert.equal(computeOverallGrade(perfect, false).grade, "F");
  assert.equal(computeOverallGrade([], false).score, 0);
});

test("uptime: category scores stay within 0 to 100", () => {
  assert.equal(categoryGrade(105, []).score, 100);
  assert.equal(categoryGrade(-20, []).score, 0);
});

test("uptime: an untrusted certificate is an F, an EC key is not marked down", () => {
  assert.equal(gradeUptimeSsl(inspect({}, { hostname: "other.org" }), "TLSv1.3").grade, "F");
  assert.equal(gradeUptimeSsl(inspect(), "TLSv1.3").score, 100);
});

test("uptime: a 403 says the site refused us", () => {
  const grade = gradeResponse({ statusCode: 403, statusText: "", responseTimeMs: 1, ttfbMs: 1, isUp: false });
  assert.equal(grade.grade, "F");
  assert.match(grade.reasons[0], /refused our request/);
});

test("API: a 4xx is an answer, a 5xx is down", () => {
  for (const code of [400, 401, 403, 404, 405, 429]) assert.equal(classifyStatus(code, false), "answered");
  assert.equal(classifyStatus(404, true), "answered");
  assert.equal(classifyStatus(503, false), "down");
  assert.equal(classifyStatus(200, false), "up");
  assert.equal(classifyStatus(200, true), "redirect");
  assert.equal(classifyStatus(304, false), "up");
});

test("API: 307 and 308 keep the method, 301 and 302 turn POST into GET", () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "HEAD"]) {
    assert.equal(methodAfterRedirect(307, method), method);
    assert.equal(methodAfterRedirect(308, method), method);
  }
  assert.equal(methodAfterRedirect(301, "POST"), "GET");
  assert.equal(methodAfterRedirect(302, "POST"), "GET");
  assert.equal(methodAfterRedirect(302, "PUT"), "PUT");
  assert.equal(methodAfterRedirect(303, "PUT"), "GET");
  assert.equal(methodAfterRedirect(303, "HEAD"), "HEAD");
});

test("API: an Origin goes with every request, and OPTIONS is a preflight", () => {
  assert.equal(requestHeaders("GET").Origin, "https://exit1.dev");
  assert.equal(requestHeaders("GET")["Access-Control-Request-Method"], undefined);
  assert.equal(requestHeaders("OPTIONS")["Access-Control-Request-Method"], "GET");
});

test("ping: names, addresses and ports are read as typed", () => {
  const cases = {
    "example.com": { host: "example.com" },
    " HTTPS://Example.com:8443/path?x=1 ": { host: "example.com", port: 8443 },
    "1.1.1.1:53": { host: "1.1.1.1", port: 53 },
    "2606:4700:4700::1111": { host: "2606:4700:4700::1111" },
    "[2606:4700:4700::1111]:80": { host: "2606:4700:4700::1111", port: 80 },
    "http://[2606:4700:4700::1111]/": { host: "2606:4700:4700::1111" },
    "example.com:99999": { host: "example.com" },
  };
  for (const [raw, want] of Object.entries(cases)) assert.deepEqual(parsePingTarget(raw), want, raw);
  for (const raw of ["", "   ", "https://", "a:b:c", "[example.com]"]) assert.equal(parsePingTarget(raw), undefined, raw);
});

test("ping: a refused port is a reply, silence is not", () => {
  assert.equal(isRefused("ECONNREFUSED"), true);
  assert.equal(isRefused("ETIMEDOUT"), false);
});

test("ping: statistics match the example on the page", () => {
  const stats = computeStats([14, 12, 18, 24, 21]);
  assert.equal(stats.avgMs, 17.8);
  assert.equal(stats.jitterMs, 4.25);
  assert.equal(stats.lossPercent, 0);
  assert.equal(computeStats([10, null, 20, null]).lossPercent, 50);
  assert.equal(computeStats([null]).lossPercent, 100);
  assert.equal(gradePing(20, 0, 1), "A+");
  assert.equal(gradePing(0, 100, 0), "F");
});

test("a failed connection always has a reason", () => {
  assert.match(connectErrorText(Object.assign(new AggregateError([]), { code: "ETIMEDOUT" })), /timed out/);
  assert.match(connectErrorText(Object.assign(new Error(""), { code: "EWHAT" })), /EWHAT/);
  assert.equal(connectErrorText(undefined), "Connection failed");
});

test("uptime: the words never claim more than one server saw", () => {
  const say = (statusCode, certificateInvalid = false) =>
    describeOutcome({ isUp: false, statusCode, certificateInvalid });
  assert.match(say(0).headline, /our server/);
  assert.match(say(0, true).banner, /Certificate/);
  assert.match(say(403).note, /still work in your browser/);
  assert.match(say(503).banner, /From Our Server/);
  assert.equal(describeOutcome({ isUp: true, statusCode: 200, certificateInvalid: false }).banner, "Website is Up");
});
