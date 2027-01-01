// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { dnsProviderOf, gradeDns, gradeNameservers, isNullMx, readCaa, readDmarc, readSpf } from "./dnsRules.ts";
import { parentNames, readHost, registeredName, withoutWebName } from "./hostInput.ts";

test("any way to write a domain becomes its host", () => {
  for (const text of ["https://www.Example.com/path?x=1", "www.example.com/", "www.example.com:8080", " www.example.com. ", "me@www.example.com"]) {
    assert.equal(readHost(text), "www.example.com", text);
  }
  assert.equal(readHost("_dmarc.example.com"), "_dmarc.example.com");
  assert.equal(readHost("bøger.dk"), "xn--bger-gra.dk");
  for (const bad of ["", "localhost", "a b.com", "http://"]) assert.equal(readHost(bad), null, bad);
});

test("endings in two parts stay whole", () => {
  for (const ending of ["com.tr", "co.il", "me.uk", "com.pl", "com.ar", "com.ua", "co.id", "com.tw", "co.uk"]) {
    assert.equal(registeredName(`www.shop.${ending}`), `shop.${ending}`);
    assert.equal(registeredName(ending), null);
  }
  assert.equal(registeredName("1.2.3.4"), null);
  assert.equal(withoutWebName("www.exit1.dev"), "exit1.dev");
  assert.equal(withoutWebName("mail.exit1.dev"), "mail.exit1.dev");
  assert.equal(withoutWebName("www.gov.uk"), "www.gov.uk"); // gov.uk is an ending
  assert.deepEqual(parentNames("a.b.example.co.uk"), ["b.example.co.uk", "example.co.uk"]);
  assert.deepEqual(parentNames("example.co.uk"), []);
});

const spf = (...txt) => readSpf(txt);
const dmarc = (own, parent) => readDmarc([{ name: "_dmarc.a.b.com", txt: own ? [own] : [] }, { name: "_dmarc.b.com", txt: parent ? [parent] : [] }]);
const STRONG = { spf: spf("v=spf1 -all"), dmarc: dmarc("v=DMARC1; p=reject") };
const facts = (extra = {}) => ({ isSubdomain: false, ipv4: 1, ipv6: 1, ns: 2, hasSoa: true, mx: 1, nullMx: false, ...STRONG, caa: { count: 1, foundAt: null, inherited: false }, ...extra });

test("only an SPF record that rules others out is strict", () => {
  for (const good of ["v=spf1 include:_spf.google.com ~all", "v=spf1 -all", "v=spf1 redirect=_spf.google.com"]) assert.equal(spf(good).strict, true, good);
  for (const weak of ["v=spf1 +all", "v=spf1 all", "v=spf1 a ?all", "v=spf1 a mx"]) assert.equal(spf(weak).strict, false, weak);
  assert.equal(spf("v=spf1 -all", "v=spf1 a -all").strict, false);
  assert.equal(spf("v=spf10 -all").found, false);
});

test("policy none does not block, and a subdomain follows sp", () => {
  assert.equal(dmarc("v=DMARC1; p=none; rua=mailto:a@b.com").blocks, false);
  assert.equal(dmarc("v=DMARC1;p=quarantine").blocks, true);
  const inherited = dmarc(null, "v=DMARC1; p=reject; sp=none");
  assert.deepEqual([inherited.policy, inherited.inherited, inherited.foundAt], ["none", true, "_dmarc.b.com"]);
  assert.equal(dmarc(null, "v=DMARC1; p=reject").blocks, true);
  // On its own name sp says nothing about the name itself.
  assert.equal(dmarc("v=DMARC1; p=reject; sp=none").policy, "reject");
});

test("weak mail records are issues, not praise", () => {
  const weak = gradeDns(facts({ spf: spf("v=spf1 +all"), dmarc: dmarc("v=DMARC1; p=none") }));
  assert.match(weak.issues.join("\n"), /\+all[\s\S]*policy none/);
  assert.deepEqual(gradeDns(facts()).issues, []);
  assert.equal(gradeDns(facts()).grade, "A+");
});

test("a null MX is a choice, not a mail server", () => {
  assert.equal(isNullMx([{ exchange: "" }]), true);
  assert.equal(isNullMx([]), false);
  const r = gradeDns(facts({ nullMx: true }));
  assert.ok(r.goodPoints.includes("Accepts no email (null MX)"));
  assert.match(gradeDns(facts({ mx: 0 })).issues[0], /Mail goes to the address of the domain itself/);
});

test("www is not blamed for records that belong to the domain", () => {
  const r = gradeDns(facts({ isSubdomain: true, ns: 0, hasSoa: false, mx: 0, spf: spf(), dmarc: dmarc(null, "v=DMARC1; p=reject"), caa: { count: 2, foundAt: "b.com", inherited: true } }));
  assert.deepEqual(r.issues, []);
  assert.equal(r.grade, "A+");
});

test("CAA records read the same on every Node version", () => {
  const expected = { critical: 0, tag: "issue", value: "pki.goog" };
  assert.deepEqual(readCaa({ critical: 0, issue: "pki.goog" }), expected);
  assert.deepEqual(readCaa({ critical: 0, type: "CAA", issue: "pki.goog" }), expected);
});

const server = (host, ip, v6 = ["2001::1"]) => ({ host, ipv4: [ip], ipv6: v6, provider: dnsProviderOf(host)?.name ?? null, anycast: dnsProviderOf(host)?.anycast ?? false });

test("close addresses are no fault at anycast providers, and only a hint elsewhere", () => {
  for (const [a, b] of [["ns1.vercel-dns.com", "ns2.vercel-dns.com"], ["ns1.dnsimple-edge.com", "ns2.dnsimple-edge.net"]]) {
    assert.deepEqual(gradeNameservers([server(a, "198.51.44.13"), server(b, "198.51.45.13")], a).issues, []);
  }
  const own = gradeNameservers([server("ns1.a.dk", "9.9.1.1"), server("ns2.a.dk", "9.9.2.1")], "ns1.a.dk");
  assert.deepEqual(own.issues, ["All nameservers sit in the same IPv4 /16, they may share one network"]);
  assert.equal(dnsProviderOf("ns1.mydomainname.com"), null);
});

test("a hidden primary is a note, not an issue", () => {
  const r = gradeNameservers([server("ns1.a.dk", "9.9.1.1"), server("ns2.b.dk", "8.8.2.1")], "hidden.a.dk");
  assert.deepEqual(r.issues, []);
  assert.match(r.notes[0], /hidden primary/);
  assert.equal(r.grade, "A+");
});
