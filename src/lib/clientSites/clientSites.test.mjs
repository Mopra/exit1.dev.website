// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { isWebPort, parseAddresses, readAddress, readField } from "./addresses.ts";
import { findClientSites, namesOf } from "./links.ts";
import { isEmptyPage, pageTitle, signOfAddress, signOfPage, visibleText } from "./pageSigns.ts";
import { countLevels, isLateCertificate, judge, reportAsText, worstFirst } from "./verdict.ts";

const NOW = Date.parse("2026-12-23T12:00:00Z");
const inDays = (n) => new Date(NOW + n * 86_400_000).toISOString();

/* ---- addresses ---- */

test("a pasted list becomes hosts, once each", () => {
  const { hosts, rejected } = parseAddresses("https://www.One.com/path?x=1, One client\ntwo.co.uk; one.com\n<three.dk>\nbøger.dk");
  assert.deepEqual(hosts, ["www.one.com", "two.co.uk", "three.dk", "xn--bger-gra.dk"]);
  assert.deepEqual(rejected, []);
});

test("addresses that are not a public site by name are refused", () => {
  for (const bad of [
    "127.0.0.1", "http://169.254.169.254/latest", "http://[::1]/", "2130706433.", "0x7f.1", "localhost", "site.com:8080",
    "ftp://site.com", "file:///etc/passwd", "user:pw@site.com", "a..com", "-a.com", "javascript:alert(1)", "me@agency.com",
  ]) {
    assert.equal(readAddress(bad), null, bad);
  }
  assert.equal(readAddress("site.com:443")?.href, "https://site.com/");
  assert.equal(readAddress("site.com.")?.hostname, "site.com");
});

test("only the two web ports pass", () => {
  assert.equal(isWebPort(new URL("http://a.com:443/")), true);
  assert.equal(isWebPort(new URL("https://a.com/")), true);
  assert.equal(isWebPort(new URL("http://a.com:8080/")), false);
  assert.equal(isWebPort(new URL("gopher://a.com:80/")), false);
});

test("one address is a page, several are a list", () => {
  assert.deepEqual(readField(" agency.com/work "), { kind: "page", url: "https://agency.com/work" });
  assert.equal(readField("a.com\nb.com").kind, "list");
  assert.equal(readField("a.com\na.com").kind, "list");
  assert.equal(readField("hello there").kind, "nothing");
});

/* ---- links ---- */

test("client sites are found, and everything else is left out", () => {
  const html = `
    <a href="/work">Work</a> <a href='/case-studies/acme'>Case</a> <a href="https://blog.agency.co.uk">Blog</a>
    <a class=x href=https://client-one.com/home>One</a>
    <a href="https://www.client-one.com">Again</a>
    <a target="_blank" href="//client-two.co.uk/?a=1&amp;b=2">Two</a>
    <a href="https://shop.client-three.com">Three</a> <a href="https://client.webflow.io">Four</a>
    <a href="https://www.facebook.com/agency">fb</a> <a href="https://apps.apple.com/x">app</a>
    <a href="https://maps.google.com">map</a> <a href="mailto:a@b.com">m</a> <a href="tel:1">t</a>
    <a href="http://10.0.0.1/">ip</a> <a href="https://x.com:8443">port</a> <a data-href="https://no.com">no</a>
    <abbr href="https://abbr.com">no</abbr>`;
  assert.deepEqual(findClientSites(html, "https://www.agency.co.uk/portfolio"), {
    sites: ["client-one.com", "client-two.co.uk", "shop.client-three.com", "client.webflow.io"],
    otherPages: ["https://www.agency.co.uk/work", "https://www.agency.co.uk/case-studies/acme"],
  });
});

test("a hostile page does not take long to read", () => {
  const started = Date.now();
  for (const piece of ["<a", "<a ", "<a href", "<a href= ", "<a href='", "<base "]) {
    findClientSites(piece.repeat(1_500_000 / piece.length), "https://agency.com/");
  }
  for (const piece of ["<script", "<", "<!--", "<title", "&nbsp;", " ", "<meta "]) {
    const html = piece.repeat(100_000 / piece.length);
    signOfPage({ url: "https://a.com/", status: 200, html, header: () => null });
    isEmptyPage(html);
  }
  assert.ok(Date.now() - started < 3000, `took ${Date.now() - started} ms`);
});

test("www is only tried for a registered name of its own", () => {
  assert.deepEqual(namesOf("client.co.uk"), { other: "www.client.co.uk", registered: "client.co.uk", group: "client.co.uk" });
  assert.equal(namesOf("www.client.com").other, "client.com");
  assert.equal(namesOf("shop.client.com").other, null);
  assert.deepEqual(namesOf("client.github.io"), { other: null, registered: null, group: "client.github.io" });
});

/* ---- pages ---- */

const sign = (html, extra = {}) => signOfPage({ url: "https://a.com/", status: 200, html, header: () => null, ...extra });

test("pages from hosts and domain dealers are recognised", () => {
  assert.equal(sign("<title>Website Expired</title>"), "expired");
  assert.equal(sign("<title>ConnectYourDomain Error | Wix.com</title>", { status: 404 }), "not-connected");
  assert.equal(sign("<title>Welcome to nginx!</title>"), "default");
  assert.equal(sign("<html><body><h1>It works!</h1></body></html>"), "default");
  assert.equal(sign("<title>Account Suspended</title>"), "suspended");
  assert.equal(sign("<h1>client.com</h1><p>This domain is for sale</p>"), "for-sale");
  assert.equal(sign('<script>window.onload=function(){window.location.href="/lander"}</script>'), "for-sale");
  assert.equal(sign("<title>Just a moment...</title>", { status: 403 }), "blocked");
  assert.equal(sign("", { header: (n) => (n === "cf-mitigated" ? "challenge" : null) }), "blocked");
  assert.equal(signOfAddress("https://www.hugedomains.com/domain_profile.cfm?d=x"), "for-sale");
});

test("a real site that mentions such words is left alone", () => {
  const article = `<title>How we moved a client</title><p>${"The page said: this domain is for sale. ".repeat(60)}</p>`;
  assert.equal(sign(article), null);
  assert.equal(sign("<title>The House is for sale | Estate agents</title><p>Homes</p>"), null);
  assert.equal(sign("<title>Nginx consulting</title><p>We help you.</p>"), null);
  assert.equal(sign("<script>var a='this domain is for sale'</script><p>Bakery</p>"), null);
});

test("text and title are read without tags", () => {
  assert.equal(visibleText("<style>x</style><!-- no --><p>Hi <b>you</b>&amp;me</p>"), "Hi you &me");
  assert.equal(pageTitle("<head><title data-x> A  b </title>"), "A b");
  assert.equal(isEmptyPage("<html><body></body></html>"), true);
  assert.equal(isEmptyPage('<div id="root"></div><script src="a.js"></script>'), false);
});

/* ---- verdict ---- */

const cert = (host, left, life = 90) => ({ host, validFrom: inDays(left - life), validTo: inDays(left) });
const page = (host, extra = {}) => ({ kind: "answer", url: `https://${host}/`, status: 200, sign: null, empty: false, certificates: [cert(host, 60)], ...extra });
const fail = (host, reason, extra = {}) => ({ kind: "fail", reason, url: `https://${host}/`, certificates: [], ...extra });
const verdict = (o) => judge({ host: "a.com", ...o }, NOW);

test("a site that opens is fine", () => {
  const r = verdict({ main: page("a.com"), other: { host: "www.a.com", https: page("www.a.com", { status: 301 }) } });
  assert.equal(r.level, "ok");
  assert.equal(r.watch, "https://a.com");
});

test("could not check is never a problem, and never called down", () => {
  const cases = [
    { main: page("a.com", { status: 403 }) },
    { main: page("a.com", { status: 429 }) },
    { main: page("a.com", { status: 401 }) },
    { main: page("a.com", { status: 503, sign: "blocked" }) },
    { main: page("a.com", { sign: "blocked" }) },
    ...["timeout", "refused", "broken", "dns-unsure", "loop", "limit", "odd-address"].map((r) => ({ main: fail("a.com", r) })),
  ];
  for (const o of cases) {
    const r = verdict(o);
    assert.equal(r.level, "unclear", JSON.stringify(o.main));
    assert.match(r.findings[0].title, /^Could not check/);
    assert.match(r.findings[0].text, /does not mean the site is down|does not mean it is down|may be down, or/);
  }
});

test("what a visitor meets is a problem", () => {
  assert.equal(verdict({ main: page("a.com", { status: 526 }) }).level, "problem");
  assert.equal(verdict({ main: page("a.com", { status: 404 }) }).level, "problem");
  assert.equal(verdict({ main: page("a.com", { sign: "expired" }) }).findings[0].code, "expired");
  assert.equal(verdict({ main: fail("a.com", "no-address") }).level, "problem");
  const expired = verdict({ main: fail("a.com", "cert-expired", { badCertificate: { validTo: "2026-10-07T00:00:00Z", names: [] } }) });
  assert.match(expired.findings[0].text, /ended on 7 October 2026/);
});

test("a domain that is gone says so", () => {
  const main = fail("a.com", "no-address");
  assert.equal(verdict({ main, domain: { name: "a.com", registered: false, status: [] } }).findings[0].code, "domain-lapsed");
  assert.equal(verdict({ main, domain: { name: "a.com", registered: true, status: ["redemption period"] } }).findings[0].code, "domain-lapsed");
  assert.match(verdict({ main, domain: { name: "a.com", registered: true, status: ["client hold"] } }).findings[0].text, /on hold/);
  const deleted = verdict({ main, domain: { name: "a.com", registered: true, status: ["pending delete"] } }).findings[0];
  assert.equal(deleted.code, "domain-lapsed");
  assert.doesNotMatch(deleted.text, /still get it back/);
  // The registry lacking a record is no proof while the site opens.
  assert.equal(verdict({ main: page("a.com"), domain: { name: "a.com", registered: false, status: [] } }).level, "ok");
});

test("a date the registry moved by itself is not trusted", () => {
  const domain = { name: "a.com", registered: true, expires: inDays(-15), extendedTo: inDays(350), status: [] };
  const found = verdict({ main: page("a.com"), domain }).findings[0];
  assert.equal(found.code, "domain-ended");
  assert.match(found.text, /also when nobody paid/);
  // The last day is not over yet.
  assert.equal(verdict({ main: page("a.com"), domain: { name: "a.com", registered: true, expires: inDays(0.5), status: [] } }).findings[0].code, "domain-soon");
});

test("with and without www", () => {
  const missing = fail("www.a.com", "no-address");
  assert.equal(verdict({ main: page("a.com"), other: { host: "www.a.com", https: missing } }).level, "look");
  assert.equal(judge({ host: "www.a.com", main: page("www.a.com"), other: { host: "a.com", https: fail("a.com", "no-address") } }, NOW).level, "problem");
  const only = verdict({ main: fail("a.com", "no-address"), other: { host: "www.a.com", https: page("www.a.com") } });
  assert.equal(only.findings[0].code, "other-name-only");
  assert.equal(only.watch, "https://www.a.com");
  const badCert = fail("www.a.com", "cert-name");
  assert.equal(verdict({ main: page("a.com"), other: { host: "www.a.com", https: badCert } }).level, "problem");
  assert.equal(verdict({ main: page("a.com"), other: { host: "www.a.com", https: badCert, http: page("www.a.com") } }).level, "look");
  // Refusing robots is no finding here either.
  assert.equal(verdict({ main: page("a.com"), other: { host: "www.a.com", https: page("www.a.com", { status: 403 }) } }).level, "ok");
});

test("a certificate is late by its share of life left, at most 14 days", () => {
  assert.equal(isLateCertificate(cert("a.com", 13, 90), NOW), true);
  assert.equal(isLateCertificate(cert("a.com", 20, 90), NOW), false);
  assert.equal(isLateCertificate(cert("a.com", 12, 45), NOW), false);
  assert.equal(isLateCertificate(cert("a.com", 3, 6), NOW), false);
  assert.equal(isLateCertificate(cert("a.com", 13, 365), NOW), true);
});

test("dates that are near are worth a look", () => {
  const soon = verdict({ main: page("a.com", { certificates: [cert("a.com", 5)] }), domain: { name: "a.com", registered: true, expires: inDays(10), status: [] } });
  assert.deepEqual(soon.findings.map((f) => f.code), ["certificate-soon", "domain-soon"]);
  assert.equal(soon.level, "look");
  // Another site's certificate, after a redirect, is not this client's.
  assert.equal(verdict({ main: page("b.com", { certificates: [cert("a.com", 60), cert("b.com", 2)] }) }).level, "ok");
});

test("worst first, counted, and copied as text", () => {
  const results = [
    verdict({ main: page("a.com") }),
    judge({ host: "b.com", main: fail("b.com", "timeout") }, NOW),
    judge({ host: "c.com", main: fail("c.com", "no-address") }, NOW),
    judge({ host: "d.com", main: page("d.com", { empty: true }) }, NOW),
  ];
  assert.deepEqual(worstFirst(results).map((r) => r.host), ["c.com", "d.com", "b.com", "a.com"]);
  assert.deepEqual(countLevels(results), { problem: 1, look: 1, unclear: 1, ok: 1 });
  const text = reportAsText(results, new Date(NOW));
  assert.match(text, /c\.com: PROBLEM[\s\S]*b\.com: COULD NOT CHECK[\s\S]*a\.com: FINE \(certificate ends/);
  assert.doesNotMatch(text, /[\u2013\u2014]| -- /);
});

/* ---- faults found in review ---- */

test("a page address full of slashes does not freeze the server", () => {
  const started = Date.now();
  findClientSites('<a href="/x">x</a>'.repeat(80_000), `https://a.com/a${"/".repeat(1900)}b`);
  findClientSites(`<a href="/${"/".repeat(3000)}b">x</a>`.repeat(400), "https://a.com/");
  assert.ok(Date.now() - started < 1500, `took ${Date.now() - started} ms`);
});

test("letters that grow in lowercase do not move the links", () => {
  assert.deepEqual(findClientSites('<p>\u0130\u0130\u0130stanbul</p><a href="https://one.com">1</a>', "https://ajans.com.tr/").sites, ["one.com"]);
  assert.equal(pageTitle("\u0130\u0130<title>Hi</title>"), "Hi");
});

test("a firewall page with an error status is not the site's fault", () => {
  const html = "<h1>Your access to this site has been limited by the site owner</h1><p>HTTP response code 503</p>";
  assert.equal(sign(html, { status: 503 }), "blocked");
  assert.equal(verdict({ main: page("a.com", { status: 503 }) }).level, "look");
});

test("a name that only forwards back to the one that failed does not count as open", () => {
  const back = page("a.com", { status: 301, forwardsTo: "www.a.com" });
  const r = judge({ host: "www.a.com", main: fail("www.a.com", "timeout"), other: { host: "a.com", https: back } }, NOW);
  assert.equal(r.level, "unclear");
  assert.equal(r.watch, "https://www.a.com");
});
