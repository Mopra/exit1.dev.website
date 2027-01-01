import { daysLeft, isPendingDelete, isRedemption } from "../domainRules.ts";
import type { PageSign } from "./pageSigns.ts";

// Client site checker: from what we saw to what we say. Pure, and the only
// place with the words the visitor reads.
//
// The rule that matters most: a site that did not let us in, or did not answer
// one server on one evening, is "could not check". It is never called down.

export type Level = "problem" | "look" | "unclear" | "ok";

export type FailReason =
  | "no-address" // the name has no address in DNS, confirmed by a public resolver
  | "dns-broken" // its name servers fail to answer, confirmed the same way
  | "dns-unsure" // we got no DNS answer, and could not confirm why
  | "private" // the name points inside a private network
  | "timeout"
  | "refused"
  | "broken" // the connection was cut or was not https
  | "cert-expired"
  | "cert-not-yet"
  | "cert-name"
  | "cert-untrusted"
  | "cert-chain"
  | "loop"
  | "odd-address" // a redirect to a port or scheme we do not follow
  | "limit"; // our own time or request limit

export interface Certificate {
  host: string;
  validFrom: string;
  validTo: string;
}

/** How one address behaved, redirects included. */
export type Visit =
  | {
      kind: "answer";
      /** Where the redirects ended. */
      url: string;
      /** The host it forwards to, when we did not follow. */
      forwardsTo?: string;
      status: number;
      sign: PageSign | null;
      empty: boolean;
      certificates: Certificate[];
    }
  | {
      kind: "fail";
      reason: FailReason;
      /** The address that failed: the site itself, or one it forwards to. */
      url: string;
      /** For a refused certificate: when it ends and the names it is for. */
      badCertificate?: { validTo?: string; names: string[] };
      certificates: Certificate[];
    };

export interface Observation {
  host: string;
  main: Visit;
  /** Plain http, tried only when https gave no connection. */
  mainHttp?: Visit;
  /** The same name with or without www. */
  other?: { host: string; https: Visit; http?: Visit };
  domain?: {
    name: string;
    /** False when the registry says it has no such domain. */
    registered: boolean;
    expires?: string;
    /** The registry's own date, when it moved it ahead by itself after `expires`. */
    extendedTo?: string;
    /** The registry's status words, lowercase. */
    status: string[];
  };
}

export interface Finding {
  code: string;
  level: Exclude<Level, "ok">;
  /** Higher is worse. Orders findings and sites. */
  weight: number;
  title: string;
  text: string;
  /** How the visitor can see it with their own eyes. */
  check: string;
}

export interface SiteResult {
  host: string;
  level: Level;
  weight: number;
  findings: Finding[];
  /** The address to put on a watch list. */
  watch: string;
  certificateEnds?: string;
  domainEnds?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const PRIVATE_WINDOW = "in a private window";

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function daysUntil(iso: string, now: number): number {
  return Math.floor((new Date(iso).getTime() - now) / DAY_MS);
}

function hostOf(url: string): string {
  return new URL(url).hostname;
}

function isCertificateFault(reason: FailReason): boolean {
  return reason.startsWith("cert-") && reason !== "cert-chain";
}

/** Opens for a visitor: any page the owner meant to show. */
function opens(visit: Visit | undefined): visit is Extract<Visit, { kind: "answer" }> {
  return visit?.kind === "answer" && visit.status < 400 && (visit.sign === null || visit.sign === "blocked");
}

/** It answers, but only to send the visitor back to the name that failed. */
function leadsBackTo(visit: Visit, host: string): boolean {
  return visit.kind === "answer" && visit.forwardsTo === host;
}

function openIt(address: string): string {
  return `Open ${address} ${PRIVATE_WINDOW}.`;
}

/** Statuses that say "not you", not "not working". */
function refusedUs(status: number): boolean {
  return status !== 402 && status !== 404 && status !== 410 && status >= 400 && status < 500;
}

const SIGN_WORDS: Record<Exclude<PageSign, "blocked">, { title: string; text: string; weight: number }> = {
  expired: {
    title: "Shows an \"expired\" page",
    text: "Visitors see a page that says the website or the domain has expired. It may only be an unpaid renewal.",
    weight: 92,
  },
  suspended: {
    title: "Shows a \"suspended\" page",
    text: "Visitors see a page from the hosting company or shop system that says the site is closed. Often a bill was not paid.",
    weight: 91,
  },
  "for-sale": {
    title: "Shows a parking page",
    text: "Visitors see a page from a domain company, with ads or an offer to buy the name. The domain may have lapsed, or it was never set up.",
    weight: 93,
  },
  "not-connected": {
    title: "No website behind the domain",
    text: "The domain points to a host that has no website for it, so visitors see the host's error page.",
    weight: 90,
  },
  default: {
    title: "Shows the server's own page",
    text: "Visitors see the web server's default page or a list of files, not a website.",
    weight: 85,
  },
};

function statusText(status: number): string {
  if (status === 526) return "Cloudflare does not accept the certificate on the server behind it (error 526).";
  if (status === 525) return "Cloudflare could not make a secure connection to the server behind it (error 525).";
  if (status >= 520 && status <= 524) return `Cloudflare is in front and could not get an answer from the server behind it (error ${status}).`;
  if (status === 530) return "Cloudflare is in front and cannot find the server behind it (error 530).";
  if (status === 402) return "The host answered with error 402, \"payment required\". The site is often paused over a bill.";
  if (status >= 500) return `The server answered with error ${status}. Something on the server is broken.`;
  return `The front page answered with error ${status}, "not found".`;
}

function certificateFinding(host: string, visit: Extract<Visit, { kind: "fail" }>): Finding {
  const names = visit.badCertificate?.names ?? [];
  const ended = visit.badCertificate?.validTo;
  let why: string;
  switch (visit.reason) {
    case "cert-expired":
      why = ended ? `The certificate ended on ${formatDay(ended)}.` : "The certificate has ended.";
      break;
    case "cert-not-yet":
      why = "The certificate is not valid yet.";
      break;
    case "cert-name":
      why = names.length > 0 ? `The certificate is for ${names.slice(0, 2).join(" and ")}, not for ${host}.` : `The certificate is for another name, not for ${host}.`;
      break;
    default:
      why = "The certificate was not issued by a company that browsers trust.";
  }
  return {
    code: visit.reason,
    level: "problem",
    weight: 80,
    title: "Gives a security warning",
    text: `${why} Browsers stop visitors with a warning before they see the page.`,
    check: `Open https://${host} ${PRIVATE_WINDOW}. The warning says what is wrong with the certificate.`,
  };
}

const NOT_DOWN = "This does not mean the site is down.";

function unclear(code: string, title: string, text: string, host: string): Finding {
  return { code, level: "unclear", weight: 20, title, text, check: openIt(host) };
}

function mainFindings(o: Observation): Finding[] {
  const { host, main } = o;

  if (main.kind === "answer") {
    const at = hostOf(main.url);
    const forwards = at !== host ? ` ${host} forwards to ${at}.` : "";
    if (main.sign === "blocked") {
      return [unclear("blocked", "Could not check: it keeps out robots", `A filter on the site stopped our check. ${NOT_DOWN}${forwards}`, host)];
    }
    if (main.sign) {
      const words = SIGN_WORDS[main.sign];
      return [{ code: main.sign, level: "problem", weight: words.weight, title: words.title, text: words.text + forwards, check: openIt(host) }];
    }
    if (refusedUs(main.status)) {
      const why = main.status === 401 ? "The site asks for a password." : `The site refused our check (error ${main.status}). Many sites do that to robots.`;
      return [unclear("refused-us", "Could not check: it did not let us in", `${why} ${NOT_DOWN}${forwards}`, host)];
    }
    if (main.status === 503) {
      return [
        {
          code: "status-503",
          level: "look",
          weight: 64,
          title: "Said \"not available right now\" (503)",
          text: `The server answered twice with error 503. The site may be overloaded, under maintenance, or keeping out robots like ours.${forwards}`,
          check: openIt(host),
        },
      ];
    }
    if (main.status >= 400) {
      const gone = main.status === 404 || main.status === 410;
      return [
        {
          code: `status-${main.status}`,
          level: "problem",
          weight: gone ? 75 : 88,
          title: gone ? "Front page not found" : `Shows an error (${main.status})`,
          text: `${statusText(main.status)}${main.status >= 500 ? " We tried twice." : ""}${forwards}`,
          check: openIt(host),
        },
      ];
    }
    const found: Finding[] = [];
    if (main.empty) {
      found.push({ code: "empty", level: "look", weight: 58, title: "Opens as an empty page", text: `The page has no text and no pictures.${forwards}`, check: openIt(host) });
    }
    if (main.url.startsWith("http:")) {
      found.push({
        code: "no-https",
        level: "look",
        weight: 55,
        title: "Ends without https",
        text: `Visitors end on ${at} over plain http, and browsers write "Not secure" next to the address.`,
        check: `Open ${host} ${PRIVATE_WINDOW} and look left of the address.`,
      });
    }
    return found;
  }

  // From here on the site gave us no page.
  const failedAt = hostOf(main.url);
  const via = failedAt !== host ? `${host} forwards to ${failedAt}. ` : "";

  // The other spelling works: that is the whole story.
  const other = o.other;
  if (failedAt === host && other && opens(other.https) && !leadsBackTo(other.https, host) && ["no-address", "timeout", "refused", "broken"].includes(main.reason) && !opens(o.mainHttp)) {
    const sure = main.reason === "no-address";
    return [
      {
        code: "other-name-only",
        level: sure ? "problem" : "look",
        weight: sure ? 86 : 60,
        title: `Only ${other.host} opens`,
        text: sure
          ? `${host} has no address on the internet, so people who type it get an error. ${other.host} works. A forward from one name to the other fixes it.`
          : `${host} did not answer us, in two tries. ${other.host} did. People who type the first one may get nothing.`,
        check: `Type ${host} ${PRIVATE_WINDOW}, then ${other.host}.`,
      },
    ];
  }

  if (main.reason === "no-address" || main.reason === "dns-broken") {
    const d = o.domain;
    const lookUp = `Open ${host} ${PRIVATE_WINDOW}, and look the domain up on lookup.icann.org.`;
    const lapsed = d && failedAt === host && (!d.registered || isRedemption(d.status) || isPendingDelete(d.status));
    if (lapsed) {
      return [
        {
          code: "domain-lapsed",
          level: "problem",
          weight: 100,
          title: "The domain has lapsed",
          text: d.registered
            ? isRedemption(d.status)
              ? `The registration of ${d.name} was not renewed. The owner can often still get it back through the registrar, for a fee.`
              : `The registration of ${d.name} was not renewed, and the time to restore it has normally passed. It is about to be deleted, and then anyone can register it. Ask the registrar today.`
            : `${d.name} is not registered any more. If the client moved to another name, only your link needs a change.`,
          check: lookUp,
        },
      ];
    }
    const held = d?.status.some((s) => /(client|server) ?hold/.test(s));
    return [
      {
        code: main.reason,
        level: "problem",
        weight: 95,
        title: "Does not open",
        text:
          via +
          (held
            ? `The domain ${d!.name} is on hold, so no visitor finds the site. The owner has to ask the registrar why.`
            : main.reason === "dns-broken"
              ? `The name servers for ${failedAt} do not give an answer, so no visitor finds the site.`
              : `The name ${failedAt} has no address on the internet, so no visitor finds the site.`),
        check: held ? lookUp : `Open ${host} ${PRIVATE_WINDOW}, or look up ${failedAt} on dnschecker.org.`,
      },
    ];
  }

  if (isCertificateFault(main.reason)) {
    const finding = certificateFinding(failedAt, main);
    return [{ ...finding, text: via + finding.text, check: via ? openIt(host) : finding.check }];
  }

  if (main.reason === "cert-chain") {
    return [
      {
        code: "cert-chain",
        level: "look",
        weight: 50,
        title: "Certificate is missing a part",
        text: `${via}The server does not send the whole certificate. Most browsers repair that themselves, but some phones and programs show a warning.`,
        check: `Test ${failedAt} on exit1.dev/tools/ssl-checker.`,
      },
    ];
  }

  // https gave no connection, plain http did.
  if (o.mainHttp && opens(o.mainHttp)) {
    const end = o.mainHttp.url;
    return [
      end.startsWith("http:")
        ? {
            code: "http-only",
            level: "look",
            weight: 65,
            title: "Opens only without https",
            text: `https://${host} did not answer us, in two tries. Plain http did. Secure links to the site fail, and other visitors see "Not secure".`,
            check: `Open https://${host} ${PRIVATE_WINDOW}.`,
          }
        : {
            code: "https-name-fails",
            level: "look",
            weight: 45,
            title: `https://${host} does not answer`,
            text: `${host} forwards to ${hostOf(end)} for people who type it, but https://${host} did not answer us, in two tries. Secure links to it may fail.`,
            check: `Open https://${host} ${PRIVATE_WINDOW}.`,
          },
    ];
  }

  switch (main.reason) {
    case "private":
      return [
        {
          code: "private",
          level: "look",
          weight: 62,
          title: "Points to a private network",
          text: `${via}The name ${failedAt} points to an address that cannot be reached from the internet.`,
          check: openIt(host),
        },
      ];
    case "loop":
      return [unclear("loop", "Could not check: it kept forwarding us", `The site sent us from page to page without an end. Some sites do that to visitors without cookies. ${NOT_DOWN}`, host)];
    case "odd-address":
      return [unclear("odd-address", "Could not check: unusual address", `${host} forwards to an address we do not follow. ${NOT_DOWN}`, host)];
    case "limit":
      return [unclear("limit", "Could not check: out of time", `We stopped before this site was done. ${NOT_DOWN} Check it again on its own.`, host)];
    default:
      return [
        {
          ...unclear(
            "no-answer",
            "Could not check: no answer",
            `${via}${failedAt} gave our server no answer, in two tries. The site may be down, or it may keep out servers like ours. Worth opening yourself.`,
            host,
          ),
          weight: 30,
        },
      ];
  }
}

/** The name with or without www, when the site itself opened. */
function otherNameFindings(o: Observation): Finding[] {
  if (!o.other || !opens(o.main)) return [];
  const { host, https: visit, http } = o.other;
  if (visit.kind === "answer") {
    if (visit.status < 500 && visit.status !== 404) return [];
    return [
      {
        code: "other-status",
        level: "look",
        weight: 48,
        title: `${host} shows an error`,
        text: `${o.host} opens, but ${host} answers with error ${visit.status}.`,
        check: `Type ${host} ${PRIVATE_WINDOW}.`,
      },
    ];
  }

  // People type the short name. Fewer type www.
  const isShort = !host.startsWith("www.");
  const typeIt = `Type ${host} ${PRIVATE_WINDOW}.`;
  if (visit.reason === "no-address" || visit.reason === "dns-broken") {
    return [
      {
        code: "other-no-address",
        level: isShort ? "problem" : "look",
        weight: isShort ? 70 : 44,
        title: `${host} does not open`,
        text: `${o.host} works, but ${host} has no address on the internet. People who type it get an error. One DNS record and a forward fix it.`,
        check: typeIt,
      },
    ];
  }
  const httpWorks = http?.kind === "answer" && http.status < 400;
  if (isCertificateFault(visit.reason)) {
    const { text } = certificateFinding(host, visit);
    return [
      {
        code: "other-certificate",
        level: httpWorks ? "look" : "problem",
        weight: httpWorks ? 42 : 72,
        title: `${host} gives a security warning`,
        text: `${o.host} works, but https://${host} does not. ${text}${httpWorks ? " It mostly hits people who follow a link, because plain http forwards fine." : ""}`,
        check: `Open https://${host} ${PRIVATE_WINDOW}.`,
      },
    ];
  }
  if (["timeout", "refused", "broken"].includes(visit.reason)) {
    return [
      {
        code: "other-no-answer",
        level: "look",
        weight: httpWorks ? 40 : 46,
        title: `${httpWorks ? "https://" : ""}${host} did not answer`,
        text: httpWorks
          ? `${o.host} works. https://${host} gave us no answer, though plain http forwards fine. Secure links to it may fail.`
          : `${o.host} works. ${host} gave us no answer, so people who type it may get nothing.`,
        check: httpWorks ? `Open https://${host} ${PRIVATE_WINDOW}.` : typeIt,
      },
    ];
  }
  return [];
}

/**
 * A certificate that should have been renewed by now. Automatic renewal runs
 * with about a third of the lifetime left, so what counts is the share left,
 * and never more than 14 days.
 */
export function isLateCertificate(cert: Certificate, now: number): boolean {
  const left = (new Date(cert.validTo).getTime() - now) / DAY_MS;
  const life = (new Date(cert.validTo).getTime() - new Date(cert.validFrom).getTime()) / DAY_MS;
  return left <= Math.min(14, life / 5);
}

function soonest(certs: Certificate[]): Certificate | undefined {
  return certs.reduce<Certificate | undefined>((a, b) => (!a || b.validTo < a.validTo ? b : a), undefined);
}

function certificatesOf(o: Observation): Certificate[] {
  const bare = o.host.replace(/^www\./, "");
  const all = [...o.main.certificates, ...(o.other?.https.certificates ?? [])];
  return all.filter((c) => c.host.replace(/^www\./, "") === bare);
}

function dateFindings(o: Observation, now: number): Finding[] {
  const found: Finding[] = [];
  const cert = soonest(certificatesOf(o));
  if (cert && isLateCertificate(cert, now)) {
    found.push({
      code: "certificate-soon",
      level: "look",
      weight: 56,
      title: `Certificate ends on ${formatDay(cert.validTo)}`,
      text: "Certificates that renew by themselves are normally renewed before this, so the automatic renewal may have stopped. After that day browsers show a warning.",
      check: `Open https://${cert.host}, click the icon left of the address and look at the certificate's end date.`,
    });
  }
  const expires = o.domain?.registered ? o.domain.expires : undefined;
  if (expires) {
    const days = daysLeft(expires, now);
    const extended = o.domain!.extendedTo;
    const lookUp = `Look ${o.domain!.name} up on lookup.icann.org.`;
    if (days < 0) {
      found.push({
        code: "domain-ended",
        level: "look",
        weight: 57,
        title: `The domain ran out on ${formatDay(expires)}`,
        text: extended
          ? `That is the date at the registrar. The registry shows ${formatDay(extended)}, but it moves its date a year ahead by itself, also when nobody paid. Check with the client or the registrar that the renewal went through.`
          : "The registry's end date has passed. The site can stop at any time, and some weeks later the name is taken away.",
        check: lookUp,
      });
    } else if (days <= 21) {
      found.push({
        code: "domain-soon",
        level: "look",
        weight: 35,
        title: `The domain ends on ${formatDay(expires)}`,
        text: "Many domains renew by themselves. Make sure this one does, or that the client has paid.",
        check: lookUp,
      });
    }
  }
  return found;
}

export function judge(o: Observation, now: number): SiteResult {
  const main = mainFindings(o);
  const lapsed = main.some((f) => f.code === "domain-lapsed");
  const findings = [...main, ...otherNameFindings(o), ...(lapsed ? [] : dateFindings(o, now))].sort(
    (a, b) => rank(b.level) - rank(a.level) || b.weight - a.weight,
  );
  const worst = findings[0];
  return {
    host: o.host,
    level: worst?.level ?? "ok",
    weight: worst?.weight ?? 0,
    findings,
    watch: watchAddress(o),
    certificateEnds: soonest(certificatesOf(o))?.validTo,
    domainEnds: lapsed ? undefined : o.domain?.expires,
  };
}

/** The address that opens today, as long as it is still the same site. */
function watchAddress(o: Observation): string {
  const bare = o.host.replace(/^www\./, "");
  for (const visit of [o.main, o.other?.https, o.mainHttp]) {
    if (!opens(visit) || leadsBackTo(visit, o.host)) continue;
    const end = new URL(visit.url);
    if (end.hostname.replace(/^www\./, "") === bare) return end.origin;
  }
  return `https://${o.host}`;
}

function rank(level: Level): number {
  return { problem: 3, look: 2, unclear: 1, ok: 0 }[level];
}

/** Worst first. Equal ones keep a steady order while results come in. */
export function worstFirst(results: SiteResult[]): SiteResult[] {
  return [...results].sort((a, b) => rank(b.level) - rank(a.level) || b.weight - a.weight || a.host.localeCompare(b.host));
}

export function countLevels(results: SiteResult[]): Record<Level, number> {
  const count: Record<Level, number> = { problem: 0, look: 0, unclear: 0, ok: 0 };
  for (const r of results) count[r.level]++;
  return count;
}

const LEVEL_WORDS: Record<Level, string> = {
  problem: "PROBLEM",
  look: "WORTH A LOOK",
  unclear: "COULD NOT CHECK",
  ok: "FINE",
};

/** One site as text, for a mail to the client or a ticket. */
export function siteAsText(r: SiteResult): string {
  const lines = [`${r.host}: ${LEVEL_WORDS[r.level]}`];
  for (const f of r.findings) lines.push(`${f.title}. ${f.text}`, `To check: ${f.check}`);
  if (r.level === "ok") {
    const facts = [
      r.certificateEnds && `certificate ends ${formatDay(r.certificateEnds)}`,
      r.domainEnds && `domain ends ${formatDay(r.domainEnds)}`,
    ].filter(Boolean);
    if (facts.length > 0) lines[0] += ` (${facts.join(", ")})`;
  }
  return lines.join("\n");
}

export function reportAsText(results: SiteResult[], checkedAt: Date): string {
  const sorted = worstFirst(results);
  const withFindings = sorted.filter((r) => r.level !== "ok").map(siteAsText);
  const fine = sorted.filter((r) => r.level === "ok").map(siteAsText);
  return [
    `Client sites checked on ${formatDay(checkedAt.toISOString())}: ${results.length}`,
    "",
    ...withFindings.flatMap((t) => [t, ""]),
    ...(fine.length > 0 ? [fine.join("\n"), ""] : []),
    "Checked with https://exit1.dev/tools/client-site-checker",
  ].join("\n");
}
