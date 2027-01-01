// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { daysInWords, extendsByItself, isSigned, judgeRegistration, needsRegistrarRecord, parseWhoisDate } from "./domainRules.ts";

const NOW = Date.parse("2027-01-02T12:00:00Z");
const inDays = (n) => new Date(NOW + n * 86_400_000).toISOString();
const judge = (facts) => judgeRegistration({ autoExtends: true, ...facts }, NOW);

// The records of three real .com names, read 2027-01-02.
test("a .com the registry extended by itself counts as expired", () => {
  const facts = { registryExpiry: "2027-12-17T15:53:02Z", registrarExpiry: "2026-12-17T00:00:00Z", created: "2020-12-17T15:53:02Z", updated: "2026-12-18T08:25:33Z" };
  const v = judge(facts);
  assert.equal(v.status, "expired");
  assert.equal(v.expiryDate, facts.registrarExpiry);
  assert.equal(v.extendedTo, facts.registryExpiry);
  assert.equal(daysInWords(v.daysUntilExpiry), "Expired 15 days ago");
  assert.match(v.note, /does not mean that anyone paid/);
});

test("without the registrar's record the renewal is unconfirmed, never plain active", () => {
  const facts = { registryExpiry: "2027-12-17T15:53:02Z", created: "2020-12-17T15:53:02Z", updated: "2026-12-18T08:25:33Z" };
  assert.equal(judge(facts).status, "unconfirmed");
  assert.equal(judge({ registryExpiry: inDays(200), statuses: ["auto renew period"] }).status, "unconfirmed");
  assert.equal(judge({ registryExpiry: inDays(200), statuses: ["autoRenewPeriod https://icann.org/epp#autoRenewPeriod"] }).status, "unconfirmed");
  // The registrar shows the new date too: paid.
  assert.equal(judge({ ...facts, registrarExpiry: "2027-12-17T15:53:02Z" }).status, "active");
});

test("the registrar is only asked in the weeks after the yearly expiry day", () => {
  const ask = (facts) => needsRegistrarRecord({ autoExtends: true, ...facts }, NOW);
  assert.equal(ask({ registryExpiry: "2028-09-14T04:00:00Z", created: "1997-09-15T04:00:00Z" }), false);
  assert.equal(ask({ registryExpiry: "2027-11-27T21:45:37Z", created: "2007-11-27T21:45:37Z", updated: "2026-12-29T22:25:38Z" }), true);
  // New last week, or renewed early and not touched since.
  assert.equal(ask({ registryExpiry: "2027-12-28T10:00:00Z", created: "2026-12-28T10:00:00Z" }), false);
  assert.equal(ask({ registryExpiry: "2028-12-17T10:00:00Z", created: "2020-12-17T10:00:00Z", updated: "2026-10-01T10:00:00Z" }), false);
  // Country endings do not extend by themselves.
  assert.equal(ask({ registryExpiry: "2027-12-17T10:00:00Z", autoExtends: false }), false);
  assert.equal(extendsByItself("a.com"), true);
  assert.equal(extendsByItself("a.dk"), false);
});

test("status codes override a date that looks fine", () => {
  assert.equal(judge({ registryExpiry: inDays(300), statuses: ["client hold"] }).status, "on_hold");
  assert.equal(judge({ registryExpiry: inDays(300), statuses: ["serverHold https://icann.org/epp#serverHold"] }).status, "on_hold");
  assert.equal(judge({ registryExpiry: inDays(300), statuses: ["redemption period"] }).status, "expired");
  assert.match(judge({ registryExpiry: inDays(300), statuses: ["pendingDelete"] }).note, /waiting to be deleted/);
  assert.equal(judge({ registryExpiry: inDays(300), statuses: ["client delete prohibited"] }).status, "active");
});

test("the last 24 hours are not expired", () => {
  assert.equal(judge({ registryExpiry: inDays(0.1) }).status, "expiring_soon");
  assert.equal(judge({ registryExpiry: inDays(-0.1) }).status, "expired");
  // A date without a time holds through that day.
  assert.equal(judge({ registryExpiry: "2027-01-02T00:00:00.000Z" }).daysUntilExpiry, 0);
  assert.equal(judge({}).status, "unknown");
  assert.equal(daysInWords(0), "Expires within 24 hours");
  assert.equal(daysInWords(1), "Expires in 1 day");
  assert.equal(daysInWords(-1), "Expired less than a day ago");
  assert.equal(daysInWords(-2), "Expired 1 day ago");
});

test("unsigned is not signed", () => {
  for (const no of ["unsigned", "Unsigned delegation", "inactive", "no"]) assert.equal(isSigned(no), false, no);
  for (const yes of ["signedDelegation", " Signed delegation", "yes", "Active"]) assert.equal(isSigned(yes), true, yes);
});

test("dates as the registries write them", () => {
  const cases = {
    "05/02/2027 23:59:00": "2027-02-05", // .pt, day first
    "28/02/2027 23:59:00": "2027-02-28",
    "5.2.2027 10:00:00": "2027-02-05", // .fi
    "05-02-2027": "2027-02-05", // .il, .hk
    "20270205": "2027-02-05", // .br
    "20270205 #12345": "2027-02-05",
    "2027/02/05": "2027-02-05", // .jp
    "05-Feb-2027": "2027-02-05", // .uk
    "00:04:12 05-Feb-2027": "2027-02-05",
    "2029-Oct-30.": "2029-10-30", // .tr
    "2027-12-04 00:00:00+02": "2027-12-03", // .ua
    "2027-03-08T19:12:48Z": "2027-03-08",
    "2027-03-31": "2027-03-31", // .dk
    "Fri Feb 5 2027 12:00:00 GMT": "2027-02-05",
  };
  for (const [text, day] of Object.entries(cases)) assert.equal(parseWhoisDate(text)?.slice(0, 10), day, text);
  assert.equal(parseWhoisDate("not published"), undefined);
  assert.equal(parseWhoisDate(""), undefined);
});
