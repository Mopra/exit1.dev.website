// What a registration record means. Pure: takes the facts and the clock.
//
// The trap this file exists for: on the expiry day the .com registry (and most
// other generic endings) moves its own date a year ahead by itself, paid or
// not. For about 45 days after that, only the registrar's record shows that
// the name ran out.

const DAY_MS = 24 * 60 * 60 * 1000;
const YEAR_MS = 365.25 * DAY_MS;

/** The registrar can hand an unpaid name back for 45 days. A few days extra for slow records. */
const GRACE_DAYS = 50;

export type DomainStatus =
  | "active"
  | "expiring_soon"
  | "expired"
  | "on_hold" // taken out of DNS by the registrar or the registry
  | "unconfirmed" // the registry moved the date by itself, and nothing shows that the owner paid
  | "unknown";

export interface RegistrationFacts {
  /** The registry's end date, ISO. */
  registryExpiry?: string;
  /** The end date in the registrar's own record, ISO. */
  registrarExpiry?: string;
  created?: string;
  updated?: string;
  /** Status codes as the registry wrote them. */
  statuses?: string[];
  /** The registry extends names of this ending by itself on the expiry day. */
  autoExtends: boolean;
}

export interface RegistrationVerdict {
  status: DomainStatus;
  /** The date that counts for the owner. */
  expiryDate?: string;
  /** Set when the registry shows a later date that it set by itself. */
  extendedTo?: string;
  /** Whole days left. 0 is the last day, below 0 is over. */
  daysUntilExpiry?: number;
  /** What the visitor has to know beyond the date. */
  note?: string;
}

/** "clientHold https://icann.org/epp#clientHold", "client hold" and "client_hold" are one code. */
export function statusCode(raw: string): string {
  return raw
    .replace(/\(?https?:\/\/\S*/i, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

export function isRedemption(statuses: string[]): boolean {
  return statuses.some((s) => statusCode(s).includes("redemption"));
}

export function isPendingDelete(statuses: string[]): boolean {
  return statuses.some((s) => statusCode(s).startsWith("pendingdelete"));
}

/** Generic endings, and the two country endings run by the same registry as .com. */
export function extendsByItself(domain: string): boolean {
  const ending = domain.split(".").pop() ?? "";
  return ending.length > 2 || ending === "cc" || ending === "tv";
}

/** A date without a time (midnight) is good through that whole day. */
function endTime(iso: string): number {
  const time = new Date(iso).getTime();
  return time % DAY_MS === 0 ? time + DAY_MS - 1 : time;
}

export function daysLeft(iso: string, now: number): number {
  return Math.floor((endTime(iso) - now) / DAY_MS);
}

/**
 * The day the registry may have moved the date by itself: the last yearly
 * mark of the end date, when that lies in the grace time. Undefined when the
 * name was registered on that day, or renewed early and not touched since.
 */
export function recentExtension(facts: RegistrationFacts, now: number): string | undefined {
  if (!facts.autoExtends || !facts.registryExpiry) return undefined;
  const end = new Date(facts.registryExpiry);
  if (end.getTime() <= now) return undefined;
  const mark = new Date(end);
  while (mark.getTime() > now) mark.setUTCFullYear(mark.getUTCFullYear() - 1);
  if (now - mark.getTime() > GRACE_DAYS * DAY_MS) return undefined;
  if (facts.created && mark.getTime() - new Date(facts.created).getTime() < YEAR_MS / 2) return undefined;
  if (facts.updated && new Date(facts.updated).getTime() < mark.getTime() - DAY_MS) return undefined;
  return mark.toISOString();
}

function hasAutoRenewCode(facts: RegistrationFacts): boolean {
  return (facts.statuses ?? []).some((s) => statusCode(s) === "autorenewperiod");
}

/** Is the registrar's own record worth a request? Only its date settles these cases. */
export function needsRegistrarRecord(facts: RegistrationFacts, now: number): boolean {
  return hasAutoRenewCode(facts) || recentExtension(facts, now) !== undefined;
}

export function judgeRegistration(facts: RegistrationFacts, now: number): RegistrationVerdict {
  const { registryExpiry, registrarExpiry } = facts;
  const statuses = facts.statuses ?? [];

  // The registrar says it is over, and the registry shows a date at least
  // half a year later: the registry moved it by itself.
  const extended =
    registryExpiry !== undefined &&
    registrarExpiry !== undefined &&
    daysLeft(registrarExpiry, now) < 0 &&
    daysLeft(registryExpiry, now) >= 0 &&
    new Date(registryExpiry).getTime() - new Date(registrarExpiry).getTime() > YEAR_MS / 2;

  const expiryDate = extended ? registrarExpiry : registryExpiry;
  const days = expiryDate ? daysLeft(expiryDate, now) : undefined;
  const base = { expiryDate, daysUntilExpiry: days, extendedTo: extended ? registryExpiry : undefined };

  if (isRedemption(statuses)) {
    return {
      ...base,
      status: "expired",
      note: "The registration was not renewed and the domain is in the redemption period. The owner can still get it back through the registrar, usually for an extra fee.",
    };
  }
  if (isPendingDelete(statuses)) {
    return {
      ...base,
      status: "expired",
      note: "The registration was not renewed and the domain is waiting to be deleted. The time to restore it has normally passed. After that, anyone can register it.",
    };
  }
  if (extended) {
    return {
      ...base,
      status: "expired",
      note: "This is the date in the registrar's own record. The registry moved its date a year ahead by itself, which does not mean that anyone paid. If this is your domain, log in to your registrar and check the renewal today.",
    };
  }
  if (statuses.some((s) => /^(client|server)hold$/.test(statusCode(s)))) {
    return {
      ...base,
      status: days !== undefined && days < 0 ? "expired" : "on_hold",
      note: "The domain is on hold, so the website and email on it do not work. An unpaid renewal is a common reason. The registrar can tell the owner why.",
    };
  }
  if (registrarExpiry === undefined && days !== undefined && days >= 0 && needsRegistrarRecord(facts, now)) {
    return {
      ...base,
      status: "unconfirmed",
      note: "This domain reached its yearly expiry day in the last weeks. The registry then moves the date a year ahead by itself, paid or not, and we could not read the registrar's own date. If this is your domain, check in your registrar account that the renewal went through.",
    };
  }
  if (days === undefined) return { ...base, status: "unknown" };
  if (days < 0) return { ...base, status: "expired" };
  return { ...base, status: days <= 30 ? "expiring_soon" : "active" };
}

/** "Expires in 12 days", "Expires within 24 hours", "Expired 3 days ago". */
export function daysInWords(days: number): string {
  if (days > 0) return `Expires in ${days} day${days === 1 ? "" : "s"}`;
  if (days === 0) return "Expires within 24 hours";
  const ago = -days - 1; // -1 is the first day after the end.
  return ago === 0 ? "Expired less than a day ago" : `Expired ${ago} day${ago === 1 ? "" : "s"} ago`;
}

/* ---- WHOIS text ---- */

/** "unsigned" and "inactive" hold the words "signed" and "active", so look at the start only. */
export function isSigned(text: string): boolean {
  return /^(signed|yes|active)/i.test(text.trim());
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function day(year: string, month: number, date: string): string | undefined {
  const d = Number(date);
  if (month < 1 || month > 12 || d < 1 || d > 31) return undefined;
  return new Date(Date.UTC(Number(year), month - 1, d)).toISOString();
}

function monthNumber(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

/** A date as one of the registries writes it. Undefined when we cannot tell. */
export function parseWhoisDate(text: string): string | undefined {
  const t = text.trim();
  let m: RegExpMatchArray | null;

  // Day first, as in 05/02/2027 (.pt), 5.2.2027 (.fi) and 05-02-2027 (.hk).
  // Before Date, which reads those as the second of May.
  if ((m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?!\d)/))) {
    const found = day(m[3], Number(m[2]), m[1]);
    if (found) return found;
  }
  // 20270205 (.br) and 2027.02.05, 2027/02/05 (.jp) without a time.
  if ((m = t.match(/^(\d{4})[/.]?(\d{2})[/.]?(\d{2})(?=$|\s+#|\s*\()/))) return day(m[1], Number(m[2]), m[3]);
  // 05-Feb-2027, with a time in front at Nominet.
  if ((m = t.match(/^(?:\d{1,2}:\d{2}:\d{2}\s+)?(\d{1,2})[- ]([a-z]{3,9})[- ](\d{4})/i))) {
    const found = day(m[3], monthNumber(m[2]), m[1]);
    if (found) return found;
  }
  // 2027-Feb-05 (.tr)
  if ((m = t.match(/^(\d{4})-([a-z]{3,9})-(\d{1,2})/i))) {
    const found = day(m[1], monthNumber(m[2]), m[3]);
    if (found) return found;
  }
  // Date has the last word on ISO dates and "Thu Feb 22 2027".
  // A time without a zone is read as UTC, and "+02" (.ua) as "+02:00".
  const iso = t.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})([+-]\d{2})?$/);
  const native = new Date(iso ? `${iso[1]}T${iso[2]}${iso[3] ? `${iso[3]}:00` : "Z"}` : t);
  return !Number.isNaN(native.getTime()) && native.getUTCFullYear() > 1980 ? native.toISOString() : undefined;
}
