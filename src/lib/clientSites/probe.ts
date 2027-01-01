import { Resolver } from "node:dns/promises";
import { isIP } from "node:net";
import { judgeRegistration } from "../domainRules.ts";
import { fetchRdap, registrationFacts, withRegistrarDate } from "../rdap.ts";
import {
  createDeadline,
  guardedFetch,
  guardedTlsConnect,
  isBlockedAddressError,
  type Deadline,
  type GuardedResponse,
} from "../ssrfGuard.ts";
import { isWebPort } from "./addresses.ts";
import { namesOf } from "./links.ts";
import { isEmptyPage, signOfAddress, signOfPage } from "./pageSigns.ts";
import type { Certificate, FailReason, Observation, Visit } from "./verdict.ts";

// Client site checker: the network side. Looks, and leaves every judgement to
// verdict.ts. All requests go through the SSRF guard, one hop at a time.

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; exit1.dev Client Site Checker/1.0; +https://exit1.dev/tools/client-site-checker)",
  Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
  "Accept-Language": "en",
};

const VISIT_MS = 8000;
const RETRY_PAUSE_MS = 1500;
const MAX_HOPS = 6;
/** Enough for the title and the words of an error or parking page. */
const SITE_BODY_BYTES = 96 * 1024;
const PORTFOLIO_BODY_BYTES = 1536 * 1024;
/** Requests one registered name may get in one run, redirects included. */
const REQUESTS_PER_NAME = 12;

/** What the sites of one run share: the clock, and how often each name was asked. */
export class Run {
  readonly deadline: Deadline;
  private readonly asked = new Map<string, number>();

  constructor(budgetMs: number) {
    this.deadline = createDeadline(budgetMs);
  }

  /** Count one request against the name behind this host. False: no more. */
  mayAsk(host: string): boolean {
    if (this.deadline.expired()) return false;
    const { group } = namesOf(host);
    const count = (this.asked.get(group) ?? 0) + 1;
    this.asked.set(group, count);
    return count <= REQUESTS_PER_NAME;
  }
}

const REASONS: Record<string, FailReason> = {
  ENOTFOUND: "no-address",
  EAI_AGAIN: "dns-unsure",
  EAI_FAIL: "dns-unsure",
  ECONNREFUSED: "refused",
  ETIMEDOUT: "timeout",
  EHOSTUNREACH: "timeout",
  ENETUNREACH: "timeout",
  CERT_HAS_EXPIRED: "cert-expired",
  CERT_NOT_YET_VALID: "cert-not-yet",
  ERR_TLS_CERT_ALTNAME_INVALID: "cert-name",
  DEPTH_ZERO_SELF_SIGNED_CERT: "cert-untrusted",
  SELF_SIGNED_CERT_IN_CHAIN: "cert-untrusted",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "cert-chain",
  UNABLE_TO_GET_ISSUER_CERT: "cert-chain",
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: "cert-chain",
};

function failReason(err: unknown): FailReason {
  if (isBlockedAddressError(err)) return "private";
  if ((err as Error)?.name === "AbortError") return "timeout";
  const code = (err as { code?: unknown } | null)?.code;
  if (typeof code !== "string") return "broken";
  return REASONS[code] ?? (code.startsWith("CERT_") ? "cert-untrusted" : "broken");
}

interface VisitOptions {
  /** 0: the first answer is the answer, also a redirect. */
  maxHops?: number;
  maxBodyBytes?: number;
  timeoutMs?: number;
  /** A host already seen to work: a redirect there ends the visit well. */
  arrived?: string;
}

type Trip = { visit: Visit; page?: GuardedResponse };

async function travel(start: string, run: Run, options: VisitOptions = {}): Promise<Trip> {
  const { maxHops = MAX_HOPS, maxBodyBytes = SITE_BODY_BYTES, timeoutMs = VISIT_MS } = options;
  const clock = createDeadline(run.deadline.cap(timeoutMs));
  const certificates: Certificate[] = [];
  const fail = (reason: FailReason, url: string): Trip => ({ visit: { kind: "fail", reason, url, certificates } });

  let url = new URL(start);
  for (let hop = 0; ; hop++) {
    // A domain dealer's page is known by its address. No need to ask for it.
    const known = signOfAddress(url.href);
    if (known) {
      return { visit: { kind: "answer", url: url.href, status: 200, sign: known, empty: false, certificates } };
    }
    if (!isWebPort(url) || url.href.length > 2000) return fail("odd-address", start);
    if (!run.mayAsk(url.hostname)) return fail("limit", url.href);

    let res: GuardedResponse;
    try {
      res = await guardedFetch(url, { headers: HEADERS, deadline: clock, timeoutMs, maxBodyBytes });
    } catch (err) {
      // Cut off by the end of our own run: that says nothing about the site.
      if (run.deadline.remaining() < 50) return fail("limit", url.href);
      return fail(failReason(err), url.href);
    }
    if (res.certificate) certificates.push({ host: url.hostname, ...res.certificate });

    const location = res.headers.get("location");
    if (location && res.status >= 300 && res.status < 400 && maxHops > 0) {
      if (hop >= maxHops) return fail("loop", url.href);
      try {
        url = new URL(location, url);
      } catch {
        return fail("odd-address", start);
      }
      if (url.hostname === options.arrived) {
        return { visit: { kind: "answer", url: url.href, status: 200, sign: null, empty: false, certificates } };
      }
      continue;
    }

    let forwardsTo: string | undefined;
    if (location && res.status >= 300 && res.status < 400 && URL.canParse(location, url)) forwardsTo = new URL(location, url).hostname;

    const html = await res.text();
    const sign = signOfPage({ url: url.href, status: res.status, html, header: (name) => res.headers.get(name) });
    const isHtml = /html/i.test(res.headers.get("content-type") ?? "html");
    return {
      visit: {
        kind: "answer",
        url: url.href,
        forwardsTo,
        status: res.status,
        sign,
        // Only a page we have read to the end can be called empty.
        empty: res.status === 200 && isHtml && !res.bodyTruncated && isEmptyPage(html),
        certificates,
      },
      page: res,
    };
  }
}

/**
 * Why a name has no address, by two public resolvers. Null when it has one.
 * The word "no address" is only ever theirs, never our own resolver's.
 */
async function confirmDns(host: string, run: Run): Promise<FailReason | null> {
  const resolver = new Resolver({ timeout: run.deadline.cap(2500), tries: 1 });
  resolver.setServers(["1.1.1.1", "8.8.8.8"]);
  if (isIP(host) || host.startsWith("[")) return null;
  const codes = await Promise.all(
    [resolver.resolve4(host), resolver.resolve6(host)].map((answer) =>
      answer.then(
        () => "found",
        (err: { code?: string }) => err.code ?? "",
      ),
    ),
  );
  if (codes.includes("found")) return null;
  if (codes.every((c) => c === "ENOTFOUND" || c === "ENODATA")) return "no-address";
  if (codes.includes("ESERVFAIL") || codes.includes("EREFUSED")) return "dns-broken";
  return "dns-unsure";
}

/** Read the dates and names off a certificate that browsers refuse. */
function readBadCertificate(host: string, run: Run): Promise<{ validTo?: string; names: string[] } | undefined> {
  if (!run.mayAsk(host)) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const socket = guardedTlsConnect({ host, port: 443, servername: host, rejectUnauthorized: false }, () => {
      const cert = socket.getPeerCertificate();
      const to = new Date(cert?.valid_to ?? "");
      const names = (cert?.subjectaltname ?? "")
        .split(/,\s*/)
        .filter((n) => n.startsWith("DNS:"))
        .map((n) => n.slice(4, 104));
      done({ validTo: Number.isNaN(to.getTime()) ? undefined : to.toISOString(), names });
    });
    const timer = setTimeout(() => done(undefined), run.deadline.cap(4000));
    const done = (value: { validTo?: string; names: string[] } | undefined) => {
      clearTimeout(timer);
      socket.destroy();
      resolve(value);
    };
    socket.on("error", () => done(undefined));
  });
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Our side of a failure, or one that a second look a moment later may not show. */
function deservesRetry(visit: Visit): boolean {
  if (visit.kind === "answer") return visit.status >= 500 && visit.sign === null;
  return !["private", "odd-address", "limit", "loop"].includes(visit.reason);
}

/** One visit, one more when it fails, and the facts that explain a failure. */
async function lookTwice(url: string, run: Run, options: VisitOptions = {}): Promise<Visit> {
  // Dead names first: Node resolves four names at a time, and a name server
  // that never answers would hold one of the four and starve the other sites.
  const start = new URL(url).hostname;
  const dead = run.deadline.expired() ? null : await confirmDns(start, run);
  if (dead === "no-address" || dead === "dns-broken") return { kind: "fail", reason: dead, url, certificates: [] };

  let { visit } = await travel(url, run, options);
  if (deservesRetry(visit)) {
    await pause(run.deadline.cap(RETRY_PAUSE_MS));
    const second = (await travel(url, run, options)).visit;
    // Our own limit says nothing about the site: keep what the first try saw.
    if (!(second.kind === "fail" && second.reason === "limit")) visit = second;
  }
  if (visit.kind !== "fail") return visit;

  const host = new URL(visit.url).hostname;
  if (visit.reason === "no-address" || visit.reason === "dns-unsure" || visit.reason === "timeout") {
    const dns = await confirmDns(host, run);
    if (dns !== null && (visit.reason !== "timeout" || dns !== "dns-unsure")) visit = { ...visit, reason: dns };
    // Public resolvers know the name and ours does not: our problem, not theirs.
    else if (visit.reason === "no-address") visit = { ...visit, reason: "dns-unsure" };
  } else if (visit.reason.startsWith("cert-") && visit.reason !== "cert-chain") {
    visit = { ...visit, badCertificate: await readBadCertificate(host, run) };
  }
  return visit;
}

const NO_CONNECTION: FailReason[] = ["timeout", "refused", "broken"];

async function lookUpDomain(name: string, run: Run): Promise<Observation["domain"]> {
  try {
    const answer = await fetchRdap(name, run.deadline.cap(6000));
    if (!answer) return undefined;
    if (answer.status === 404) return { name, registered: false, status: [] };
    if (!answer.record) return undefined;
    const known = registrationFacts(answer.record, name);
    const facts = await withRegistrarDate(known, answer.record, run.deadline.cap(4000));
    const { expiryDate, extendedTo } = judgeRegistration(facts, Date.now());
    return {
      name,
      registered: true,
      expires: expiryDate,
      extendedTo,
      status: (facts.statuses ?? []).map((s) => s.toLowerCase()),
    };
  } catch {
    return undefined; // The date is an extra. Without it the rest still stands.
  }
}

/**
 * Look at the same name with or without www. Over https the first answer is
 * enough. Plain http is followed: it helps nobody if it leads to the https
 * address that just failed.
 */
async function lookAtOther(host: string, main: string, run: Run): Promise<Observation["other"]> {
  const https = await lookTwice(`https://${host}/`, run, { maxHops: 0, maxBodyBytes: 1024, timeoutMs: 6000 });
  const noPage = https.kind === "fail" && (NO_CONNECTION.includes(https.reason) || https.reason.startsWith("cert-"));
  const http = noPage ? (await travel(`http://${host}/`, run, { maxBodyBytes: 1024, timeoutMs: 5000, arrived: main })).visit : undefined;
  return { host, https, http };
}

/** Everything we want to know about one site. Never throws. */
export async function observeSite(host: string, run: Run): Promise<Observation> {
  const names = namesOf(host);
  const domainLookup = names.registered ? lookUpDomain(names.registered, run) : Promise.resolve(undefined);

  const main = await lookTwice(`https://${host}/`, run);
  const mainHttp =
    main.kind === "fail" && NO_CONNECTION.includes(main.reason) && new URL(main.url).hostname === host
      ? (await travel(`http://${host}/`, run)).visit
      : undefined;

  // A site that forwards to the other name has shown us that one already.
  const seen = new Set(main.certificates.map((c) => c.host).concat(new URL(main.url).hostname));
  const worthIt = main.kind === "fail" ? main.reason !== "limit" : main.status < 400;
  const other = names.other && worthIt && !seen.has(names.other) ? await lookAtOther(names.other, host, run) : undefined;

  return { host, main, mainHttp, other, domain: await domainLookup };
}

export type PageRead = { ok: true; url: string; html: string } | { ok: false; reason: "refused-us" | "no-page" | "not-html"; status?: number };

/** The portfolio page, for its links. */
export async function readPage(url: string): Promise<PageRead> {
  const run = new Run(15_000);
  const { visit, page } = await travel(url, run, { maxBodyBytes: PORTFOLIO_BODY_BYTES, timeoutMs: 14_000 });
  if (visit.kind === "fail" || !page) return { ok: false, reason: "no-page" };
  if (visit.sign === "blocked" || (visit.status >= 400 && visit.status !== 404)) return { ok: false, reason: "refused-us", status: visit.status };
  if (visit.status !== 200) return { ok: false, reason: "no-page", status: visit.status };
  if (!/html/i.test(page.headers.get("content-type") ?? "html")) return { ok: false, reason: "not-html" };
  return { ok: true, url: visit.url, html: await page.text() };
}
