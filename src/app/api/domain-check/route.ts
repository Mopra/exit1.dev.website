import dns from "dns";
import { domainToASCII } from "url";
import { NextRequest, NextResponse } from "next/server";
import { isSigned, judgeRegistration, extendsByItself, parseWhoisDate, type DomainStatus, type RegistrationFacts } from "@/lib/domainRules";
import { isNullMx } from "@/lib/dnsRules";
import { readHost, registeredName } from "@/lib/hostInput";
import { rateLimit } from "@/lib/rateLimit";
import { fetchRdap, registrationFacts, withRegistrarDate, type RdapResponse } from "@/lib/rdap";
import { guardedTcpConnect } from "@/lib/ssrfGuard";

export const maxDuration = 30;

// ── Types ────────────────────────────────────────────────────────────

interface DnsRecords {
  a?: string[];
  aaaa?: string[];
  mx?: { priority: number; exchange: string }[];
  txt?: string[];
  ns?: string[];
}

interface DomainResult {
  domain: string;
  status: DomainStatus;
  /** The end date that counts for the owner. */
  expiryDate?: string;
  /** The later date at the registry, when it moved the date by itself. */
  extendedTo?: string;
  /** What the visitor has to know beyond the date. */
  note?: string;
  createdDate?: string;
  updatedDate?: string;
  registrar?: string;
  registrarUrl?: string;
  nameservers?: string[];
  registryStatus?: string[];
  daysUntilExpiry?: number;
  dnssec?: boolean;
  dnsRecords?: DnsRecords;
  ipAddress?: string;
  error?: string;
}

/** What one source says about the registration. */
interface DomainRecord {
  facts: RegistrationFacts;
  registrar?: string;
  registrarUrl?: string;
  nameservers?: string[];
  dnssec?: boolean;
}

// ── RDAP Query ───────────────────────────────────────────────────────

async function queryRdap(domain: string): Promise<DomainRecord | null> {
  const answer = await fetchRdap(domain, 10000);
  try {
    if (!answer?.record) return null;
    const parsed = parseRdapResponse(answer.record, domain);
    return { ...parsed, facts: await withRegistrarDate(parsed.facts, answer.record, 5000) };
  } catch {
    return null; // A record in a shape we do not know.
  }
}

function parseRdapResponse(response: RdapResponse, domain: string): DomainRecord {
  let registrar: string | undefined;
  let registrarUrl: string | undefined;

  for (const entity of response.entities || []) {
    if (entity.roles?.includes("registrar")) {
      if (entity.vcardArray?.[1]) {
        for (const prop of entity.vcardArray[1]) {
          if (prop[0] === "fn") {
            registrar = Array.isArray(prop[3]) ? prop[3].join(" ") : String(prop[3]);
            break;
          }
        }
      }
      if (entity.links) {
        for (const link of entity.links) {
          if (link.rel === "self" || link.rel === "related") {
            registrarUrl = link.href;
            break;
          }
        }
      }
      break;
    }
  }

  const rawNs = response.nameservers?.map((ns) => ns.ldhName) || [];
  const nameservers = cleanNameservers(rawNs);

  const signed = response.secureDNS?.delegationSigned;
  const dnssec = signed === true || (response.secureDNS?.dsData?.length ?? 0) > 0 || (signed === false ? false : undefined);

  return {
    facts: registrationFacts(response, domain),
    registrar,
    registrarUrl,
    nameservers: nameservers.length > 0 ? nameservers : undefined,
    dnssec,
  };
}

// ── WHOIS Fallback ───────────────────────────────────────────────────

const WHOIS_SERVERS: Record<string, string> = {
  com: "whois.verisign-grs.com",
  net: "whois.verisign-grs.com",
  org: "whois.pir.org",
  info: "whois.afilias.net",
  io: "whois.nic.io",
  dev: "whois.nic.google",
  app: "whois.nic.google",
  xyz: "whois.nic.xyz",
  me: "whois.nic.me",
  co: "whois.registry.co",
  ai: "whois.nic.ai",
  tech: "whois.nic.tech",
  online: "whois.nic.online",
  site: "whois.nic.site",
  uk: "whois.nic.uk",
  de: "whois.denic.de",
  fr: "whois.nic.fr",
  nl: "whois.sidn.nl",
  eu: "whois.eu",
  au: "whois.auda.org.au",
  ca: "whois.cira.ca",
  jp: "whois.jprs.jp",
  in: "whois.registry.in",
  br: "whois.registro.br",
  it: "whois.nic.it",
  se: "whois.iis.se",
  ch: "whois.nic.ch",
  nz: "whois.srs.net.nz",
  ru: "whois.tcinet.ru",
  pl: "whois.dns.pl",
  be: "whois.dns.be",
  za: "whois.registry.net.za",
  us: "whois.nic.us",
};

const WHOIS_QUERY_FORMAT: Record<string, (d: string) => string> = {
  de: (d) => `-T dn ${d}`,
  jp: (d) => `${d}/e`, // English output from JPRS
};

function rawWhoisQuery(server: string, query: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    // The server name can come from an IANA referral: guard it like any
    // other looked-up host.
    const socket = guardedTcpConnect({ host: server, port: 43 });

    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error(`WHOIS query timed out`));
    }, 8000);

    socket.on("connect", () => socket.write(`${query}\r\n`));
    let received = 0;
    socket.on("data", (chunk) => {
      received += chunk.length;
      if (received > 256 * 1024) {
        clearTimeout(timer);
        socket.destroy();
        reject(new Error("WHOIS response too large"));
        return;
      }
      chunks.push(chunk);
    });
    socket.on("end", () => {
      clearTimeout(timer);
      resolve(Buffer.concat(chunks).toString("utf-8"));
    });
    socket.on("error", (err) => {
      clearTimeout(timer);
      reject(new Error(`WHOIS failed: ${err.message}`));
    });
  });
}

function extractFirst(raw: string, patterns: RegExp[]): string | undefined {
  for (const p of patterns) {
    const m = raw.match(p);
    if (m) return m[1].trim();
  }
  return undefined;
}

function extractAll(raw: string, patterns: RegExp[]): string[] {
  for (const pattern of patterns) {
    const results: string[] = [];
    const re = new RegExp(pattern.source, pattern.flags);
    let m;
    while ((m = re.exec(raw)) !== null) results.push(m[1].trim());
    if (results.length > 0) return results;
  }
  return [];
}

const FIELD_PATTERNS = {
  expiryDate: [
    /Registry Expiry Date:\s*(.+)/i,
    /Expiry date:\s*\n?\s*(.+)/i,
    /Expiration Date:\s*(.+)/i,
    /Expiry Date:\s*(.+)/i,
    /Expire Date:\s*(.+)/i,
    /^expires\.*:\s*(.+)/im,         // Finnish dot-padded + standard
    /paid-till:\s*(.+)/i,
    /Renewal date:\s*\n?\s*(.+)/i,
    /\[Expires on\]\s*(.+)/i,        // JPRS
    /^Expires on\.*:\s*(.+)/im,      // Turkish
    /^validity:\s*(.+)/im,           // Israeli
  ],
  createdDate: [
    /Creation Date:\s*(.+)/i,
    /Registered on:\s*\n?\s*(.+)/i,
    /Registration Date:\s*(.+)/i,
    /^Registered:\s+(.+)/im,         // Danish
    /^created\.*:\s*(.+)/im,         // Finnish dot-padded + standard
    /\[Created on\]\s*(.+)/i,        // JPRS
    /Original Created:\s*(.+)/i,     // NZ
    /^Created on\.*:\s*(.+)/im,      // Turkish
    /^assigned:\s*(.+)/im,           // Israeli
  ],
  updatedDate: [
    /Updated Date:\s*(.+)/i,
    /Last updated:\s*\n?\s*(.+)/i,
    /Last Update:\s*(.+)/i,
    /last-modified:\s*(.+)/i,
    /^Changed:\s*(.+)/im,            // DENIC
    /^modified\.*:\s*(.+)/im,        // Finnish dot-padded
    /\[Last Updated\]\s*(.+)/i,      // JPRS
  ],
  registrar: [
    /^registrar\.*:\s*(.+)/im,       // Standard + Finnish dot-padded
    /Registrar Name:\s*(.+)/i,
    /Sponsoring Registrar:\s*(.+)/i,
  ],
  registrarUrl: [
    /Registrar URL:\s*(.+)/i,
  ],
  nameserver: [
    /Name Server:\s*(\S+)/gi,
    /Name servers:\s*\n?\s*(\S+)/gi,
    /Nameserver:\s*(\S+)/gi,
    /^nserver\.*:\s*(\S+)/gim,       // Standard + Finnish dot-padded
    /^Hostname:\s*(\S+)/gim,         // Danish
  ],
  status: [
    /Domain Status:\s*(\S+)/gi,
    /Registration status:\s*\n?\s*(.+)/gi,
    /^status\.*:\s*(.+)/gim,         // Standard + Finnish dot-padded
  ],
};

// TLD-specific post-processors for quirky registries
type WhoisPartial = {
  registrar?: string;
  registrarUrl?: string;
  nameservers?: string[];
  registryStatus?: string[];
};

/**
 * Generic nameserver cleanup, applied to all WHOIS results.
 * Strips trailing dots, [OK] flags, IP suffixes, and other noise.
 */
function cleanNameservers(ns: string[]): string[] {
  return ns
    .map((n) =>
      n
        .replace(/\.$/, "")          // trailing dot
        .replace(/\s*\[.*\]$/, "")   // [OK], [TIMEOUT] flags (.fi)
        .replace(/\s*\|.*$/, "")     // | IPv4: ... (.pt)
        .split(/\s+/)[0]             // strip inline IPs
        .toLowerCase()
    )
    .filter((n) => n.includes(".") && !n.match(/^\d/)); // must be hostname, not IP
}

const TLD_POST_PROCESSORS: Record<string, (result: WhoisPartial, raw: string) => void> = {
  it: (result, raw) => {
    // NIC.it: Registrar block format
    if (!result.registrar) {
      const registrarBlock = raw.match(/^Registrar\n((?:\s+\S.*\n?)+)/im);
      if (registrarBlock) {
        const orgMatch = registrarBlock[1].match(/Organization:\s*(.+)/i);
        if (orgMatch) result.registrar = orgMatch[1].trim();
        if (!result.registrarUrl) {
          const webMatch = registrarBlock[1].match(/Web:\s*(https?:\/\/\S+)/i);
          if (webMatch) result.registrarUrl = webMatch[1].trim();
        }
      }
    }
    // NIC.it: Nameservers as indented block
    if (!result.nameservers?.length) {
      const nsBlock = raw.match(/^Nameservers\n((?:\s+\S.*\n?)+)/im);
      if (nsBlock) {
        const ns: string[] = [];
        for (const line of nsBlock[1].split("\n")) {
          const t = line.trim();
          if (t && t.includes(".")) ns.push(t.split(/\s+/)[0].toLowerCase());
        }
        if (ns.length > 0) result.nameservers = ns;
      }
    }
  },

  de: (result, raw) => {
    if (!result.registryStatus?.length) {
      const m = raw.match(/^Status:\s*(.+)/im);
      if (m) result.registryStatus = [m[1].trim()];
    }
  },

  uk: (result) => {
    if (result.registrar) {
      result.registrar = result.registrar.replace(/\s*\[Tag\s*=\s*[^\]]+\]\s*$/, "").trim();
    }
  },

  dk: (result, raw) => {
    if (!result.nameservers?.length) {
      const ns: string[] = [];
      const re = /^Hostname:\s*(\S+)/gim;
      let m;
      while ((m = re.exec(raw)) !== null) ns.push(m[1].toLowerCase());
      if (ns.length > 0) result.nameservers = ns;
    }
  },

  nl: (result, raw) => {
    // SIDN: registrar in block format, nameservers as "Domain nameservers:" block
    if (!result.registrar) {
      const regBlock = raw.match(/Registrar:\n((?:\s+\S.*\n?)+)/im);
      if (regBlock) {
        const firstLine = regBlock[1].split("\n")[0].trim();
        if (firstLine) result.registrar = firstLine;
      }
    }
    if (!result.nameservers?.length) {
      const nsBlock = raw.match(/Domain nameservers:\n((?:\s+\S.*\n?)+)/im);
      if (nsBlock) {
        const ns: string[] = [];
        for (const line of nsBlock[1].split("\n")) {
          const t = line.trim();
          if (t && t.includes(".")) ns.push(t.split(/\s+/)[0].toLowerCase());
        }
        if (ns.length > 0) result.nameservers = ns;
      }
    }
  },

  be: (result, raw) => {
    // DNS Belgium: registrar in "Registrar:\n\tName:\tXXX" block, nameservers as "Nameservers:" block
    if (!result.registrar) {
      const regBlock = raw.match(/Registrar:\n((?:[\t ]+.*\n?)+)/im);
      if (regBlock) {
        const nameMatch = regBlock[1].match(/Name:\s*(.+)/i);
        if (nameMatch) result.registrar = nameMatch[1].trim();
        if (!result.registrarUrl) {
          const urlMatch = regBlock[1].match(/Website:\s*(https?:\/\/\S+)/i);
          if (urlMatch) result.registrarUrl = urlMatch[1].trim();
        }
      }
    }
    if (!result.nameservers?.length) {
      const nsBlock = raw.match(/Nameservers:\n((?:[\t ]+\S.*\n?)+)/im);
      if (nsBlock) {
        const ns: string[] = [];
        for (const line of nsBlock[1].split("\n")) {
          const t = line.trim();
          if (t && t.includes(".")) ns.push(t.split(/\s+/)[0].replace(/\(.*\)/, "").toLowerCase());
        }
        if (ns.length > 0) result.nameservers = ns;
      }
    }
  },

  no: (result, raw) => {
    // Norid: "Registrar Handle: REG42-NORID" (no human-readable name available)
    // Dates are "Created: YYYY-MM-DD" which our generic patterns handle
    // No expiry date published by Norid, this is a policy limitation
    if (!result.registrar) {
      const m = raw.match(/Registrar Handle\.*:\s*(\S+)/i);
      if (m) result.registrar = m[1].trim();
    }
  },

  // .br and .pt publish the owner and no registrar. The owner can be a private
  // person, so the registrar stays empty.

  at: (result, raw) => {
    // NIC.at: registrar on same line, "changed: YYYYMMDD HH:MM:SS" format
    if (!result.registrar) {
      const m = raw.match(/registrar:\s*(.+?)(?:\s*\(.*\))?$/im);
      if (m) result.registrar = m[1].trim();
    }
  },
};

async function queryWhois(domain: string): Promise<DomainRecord | null> {
  const tld = domain.split(".").pop()!.toLowerCase();

  let server = WHOIS_SERVERS[tld];
  if (!server) {
    // Try IANA referral
    try {
      const ianaRes = await rawWhoisQuery("whois.iana.org", tld);
      const m = ianaRes.match(/whois:\s+(\S+)/i);
      if (m) server = m[1];
    } catch {
      // IANA referral failed
    }
  }

  if (!server) return null;

  try {
    const fmt = WHOIS_QUERY_FORMAT[tld];
    const query = fmt ? fmt(domain) : domain;
    const rawRes = await rawWhoisQuery(server, query);

    // Normalize line endings
    const raw = rawRes.replace(/\r\n/g, "\n");

    // Check for not found or access denied
    if (raw.length < 50) return null;
    const head = raw.slice(0, 500);
    if (/no match|not found|no data|no entries found|this domain cannot be registered/i.test(head)) {
      return null;
    }
    // Check for actual access denial (not legal disclaimers)
    // Only match at line start to avoid matching disclaimer boilerplate
    if (/^(?:access denied|requests?.+not permitted|query limit|quota exceeded)/im.test(head)) {
      return null;
    }

    const expiryStr = extractFirst(raw, FIELD_PATTERNS.expiryDate);
    const createdStr = extractFirst(raw, FIELD_PATTERNS.createdDate);
    const updatedStr = extractFirst(raw, FIELD_PATTERNS.updatedDate);
    const registrar = extractFirst(raw, FIELD_PATTERNS.registrar);
    const registrarUrl = extractFirst(raw, FIELD_PATTERNS.registrarUrl);
    const rawNs = extractAll(raw, FIELD_PATTERNS.nameserver);
    const nameservers = cleanNameservers(rawNs);
    const statuses = extractAll(raw, FIELD_PATTERNS.status);

    // DNSSEC detection from WHOIS
    const dnssecStr = extractFirst(raw, [/DNSSEC:\s*(.+)/i, /dnssec\.*:\s*(.+)/i]);
    const dnssec = dnssecStr ? isSigned(dnssecStr) : undefined;

    const expiryDate = expiryStr ? parseWhoisDate(expiryStr) : undefined;
    const createdDate = createdStr ? parseWhoisDate(createdStr) : undefined;
    const updatedDate = updatedStr ? parseWhoisDate(updatedStr) : undefined;

    // Build result, then run TLD-specific post-processor
    const partial: WhoisPartial & {
      expiryDate?: string; createdDate?: string; updatedDate?: string;
    } = {
      expiryDate,
      createdDate,
      updatedDate,
      registrar,
      registrarUrl,
      nameservers: nameservers.length > 0 ? nameservers : undefined,
      registryStatus: statuses.length > 0 ? statuses : undefined,
    };

    const postProcessor = TLD_POST_PROCESSORS[tld];
    if (postProcessor) postProcessor(partial, raw);

    // If we got nothing useful, return null
    if (!partial.expiryDate && !partial.registrar && !partial.nameservers?.length) return null;

    return {
      facts: {
        registryExpiry: partial.expiryDate,
        created: partial.createdDate,
        updated: partial.updatedDate,
        statuses: partial.registryStatus,
        autoExtends: extendsByItself(domain),
      },
      registrar: partial.registrar,
      registrarUrl: partial.registrarUrl,
      nameservers: partial.nameservers,
      dnssec,
    };
  } catch {
    return null;
  }
}

// ── Putting it together ──────────────────────────────────────────────

/** The registry's RDAP record first, with WHOIS for what it leaves out. */
function mergeRecords(rdap: DomainRecord, whois: DomainRecord | null): DomainRecord {
  if (!whois) return rdap;
  return {
    facts: {
      registryExpiry: rdap.facts.registryExpiry ?? whois.facts.registryExpiry,
      registrarExpiry: rdap.facts.registrarExpiry,
      created: rdap.facts.created ?? whois.facts.created,
      updated: rdap.facts.updated ?? whois.facts.updated,
      statuses: rdap.facts.statuses ?? whois.facts.statuses,
      autoExtends: rdap.facts.autoExtends,
    },
    registrar: rdap.registrar ?? whois.registrar,
    registrarUrl: rdap.registrarUrl ?? whois.registrarUrl,
    nameservers: rdap.nameservers ?? whois.nameservers,
    dnssec: rdap.dnssec ?? whois.dnssec,
  };
}

// ── DNS Lookup ────────────────────────────────────────────────────────

async function lookupDns(domain: string): Promise<{ dnsRecords: DnsRecords; ipAddress?: string }> {
  const dnsRecords: DnsRecords = {};
  let ipAddress: string | undefined;

  const safeResolve = async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
    try { return await fn(); } catch { return undefined; }
  };

  const [aRecords, aaaaRecords, mxRecords, txtRecords, nsRecords] = await Promise.all([
    safeResolve(() => dns.promises.resolve4(domain)),
    safeResolve(() => dns.promises.resolve6(domain)),
    safeResolve(() => dns.promises.resolveMx(domain)),
    safeResolve(() => dns.promises.resolveTxt(domain)),
    safeResolve(() => dns.promises.resolveNs(domain)),
  ]);

  if (aRecords && aRecords.length > 0) {
    dnsRecords.a = aRecords;
    ipAddress = aRecords[0];
  }
  if (aaaaRecords && aaaaRecords.length > 0) {
    dnsRecords.aaaa = aaaaRecords;
    if (!ipAddress) ipAddress = aaaaRecords[0];
  }
  if (mxRecords && mxRecords.length > 0 && !isNullMx(mxRecords)) {
    dnsRecords.mx = mxRecords
      .sort((a, b) => a.priority - b.priority)
      .map((r) => ({ priority: r.priority, exchange: r.exchange }));
  }
  if (txtRecords && txtRecords.length > 0) {
    dnsRecords.txt = txtRecords.map((r) => r.join(""));
  }
  if (nsRecords && nsRecords.length > 0) {
    dnsRecords.ns = nsRecords.map((n) => n.toLowerCase());
  }

  return { dnsRecords, ipAddress };
}

// ── Route Handler ────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "domain-check", { limit: 10 });
  if (limited) return limited;

  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "Domain is required" }, { status: 400 });
    }

    // Punycode, then letters, digits, dots and hyphens only: the name goes
    // into a WHOIS query line and an RDAP URL path.
    const host = readHost(url);
    const registered = host ? registeredName(host) : null;
    const domain = registered ? domainToASCII(registered) : null;
    if (!domain || domain.length < 3 || !domain.includes(".") || !/^[a-z0-9.-]{3,253}$/.test(domain)) {
      return NextResponse.json({ error: "Invalid domain" }, { status: 400 });
    }

    // Run RDAP and DNS lookups in parallel
    const [rdapResult, dnsResult] = await Promise.all([
      queryRdap(domain),
      lookupDns(domain),
    ]);

    let record = rdapResult;
    if (!record) {
      record = await queryWhois(domain);
    } else if (!record.facts.registryExpiry || !record.registrar || !record.nameservers) {
      record = mergeRecords(record, await queryWhois(domain));
    }

    if (!record) {
      return NextResponse.json(
        { error: "Could not retrieve domain information. The domain may not exist or the registry is unavailable." },
        { status: 404 }
      );
    }

    const result: DomainResult = {
      domain,
      ...judgeRegistration(record.facts, Date.now()),
      createdDate: record.facts.created,
      updatedDate: record.facts.updated,
      registryStatus: record.facts.statuses,
      registrar: record.registrar,
      registrarUrl: record.registrarUrl,
      nameservers: record.nameservers ?? dnsResult.dnsRecords.ns,
      dnssec: record.dnssec,
      ...dnsResult,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Check failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 }
    );
  }
}
