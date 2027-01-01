import { extendsByItself, needsRegistrarRecord, type RegistrationFacts } from "./domainRules.ts";
import { createDeadline, guardedFetch } from "./ssrfGuard.ts";

// RDAP: the registries' own answer to "who holds this domain, and until when".
// Shared by the domain expiration checker and the client site checker.

interface RdapBootstrapData {
  version: string;
  publication: string;
  services: [string[], string[]][];
}

export interface RdapResponse {
  objectClassName: string;
  ldhName: string;
  status?: string[];
  events?: Array<{ eventAction: string; eventDate: string }>;
  entities?: Array<{
    roles?: string[];
    vcardArray?: [string, Array<[string, Record<string, unknown>, string, string | string[]]>];
    links?: Array<{ rel: string; href: string }>;
  }>;
  nameservers?: Array<{ ldhName: string }>;
  secureDNS?: { delegationSigned?: boolean; dsData?: unknown[] };
  links?: Array<{ rel?: string; type?: string; href?: string }>;
}

let bootstrapCache: { data: RdapBootstrapData; expiresAt: number } | null = null;
const BOOTSTRAP_TTL_MS = 24 * 60 * 60 * 1000;

async function getBootstrap(): Promise<RdapBootstrapData> {
  if (bootstrapCache && bootstrapCache.expiresAt > Date.now()) {
    return bootstrapCache.data;
  }

  const res = await fetch("https://data.iana.org/rdap/dns.json", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) throw new Error(`Failed to fetch RDAP bootstrap: ${res.status}`);

  const data = (await res.json()) as RdapBootstrapData;
  bootstrapCache = { data, expiresAt: Date.now() + BOOTSTRAP_TTL_MS };
  return data;
}

// Known RDAP servers not in IANA bootstrap
const RDAP_SERVERS: Record<string, string> = {
  de: "https://rdap.denic.de/",
  ch: "https://rdap.nic.ch/",
};

async function getRdapServer(tld: string): Promise<string | null> {
  const lower = tld.toLowerCase();

  // 1. Check hardcoded map (for TLDs missing from IANA bootstrap)
  if (RDAP_SERVERS[lower]) return RDAP_SERVERS[lower];

  // 2. Check IANA bootstrap
  try {
    const bootstrap = await getBootstrap();

    for (const service of bootstrap.services) {
      if (service[0].includes(lower)) {
        let url = service[1][0];
        if (!url.endsWith("/")) url += "/";
        return url;
      }
    }
  } catch {
    // Bootstrap fetch failed
  }
  return null;
}

async function readRecord(url: string, timeoutMs: number): Promise<{ status: number; record?: RdapResponse } | null> {
  try {
    // The address comes from a registry list or a registry's answer and may
    // redirect to a registrar, so it goes through the SSRF guard, every hop.
    const res = await guardedFetch(url, {
      headers: { Accept: "application/rdap+json, application/json" },
      timeoutMs,
      // One budget for all the hops together.
      deadline: createDeadline(timeoutMs),
      maxRedirects: 3,
    });
    if (!res.ok) return { status: res.status };
    return { status: res.status, record: (await res.json()) as RdapResponse };
  } catch {
    return null;
  }
}

/**
 * Ask the registry about a domain. `record` is missing when the registry
 * answered without one: status 404 means it has no such domain. Null when
 * there was no usable answer at all.
 */
export async function fetchRdap(
  domain: string,
  timeoutMs: number,
): Promise<{ status: number; record?: RdapResponse } | null> {
  const server = await getRdapServer(domain.split(".").pop()!);
  if (!server) return null;
  return readRecord(`${server}domain/${encodeURIComponent(domain)}`, timeoutMs);
}

function eventDate(record: RdapResponse, action: RegExp): string | undefined {
  for (const event of record.events ?? []) {
    const time = new Date(event.eventDate);
    if (action.test(event.eventAction) && !Number.isNaN(time.getTime())) return time.toISOString();
  }
  return undefined;
}

/** The dates and status codes in a registry's record. */
export function registrationFacts(record: RdapResponse, domain: string): RegistrationFacts {
  return {
    registryExpiry: eventDate(record, /^expiration$/i),
    created: eventDate(record, /^registration$/i),
    updated: eventDate(record, /^last changed$/i) ?? eventDate(record, /^last update of rdap database$/i),
    statuses: Array.isArray(record.status) ? record.status.map(String) : undefined,
    autoExtends: extendsByItself(domain),
  };
}

/** Where the registrar keeps its own record of the domain, by the registry's link. */
function registrarRecordUrl(record: RdapResponse): string | undefined {
  const links = Array.isArray(record.links) ? record.links : [];
  const link = links.find((l) => l?.rel === "related" && /rdap/i.test(l.type ?? "") && /^https:/i.test(l.href ?? ""));
  return link?.href;
}

/**
 * The end date in the registrar's own record. Asked only in the weeks after
 * the yearly expiry day, when the registry's date alone proves nothing.
 */
export async function withRegistrarDate(
  facts: RegistrationFacts,
  record: RdapResponse,
  timeoutMs: number,
): Promise<RegistrationFacts> {
  if (!needsRegistrarRecord(facts, Date.now())) return facts;
  const url = registrarRecordUrl(record);
  const answer = url ? await readRecord(url, timeoutMs) : null;
  if (!answer?.record) return facts;
  try {
    // Only "registrar expiration" is the registrar's own date. Its plain
    // "expiration" is a copy of the registry's.
    return { ...facts, registrarExpiry: eventDate(answer.record, /^registrar expiration$/i) };
  } catch {
    return facts; // A record in a shape we do not know.
  }
}
