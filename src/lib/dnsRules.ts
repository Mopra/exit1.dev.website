import { registeredName } from "./hostInput.ts";

// What DNS records mean for a domain. Pure: records in, findings out.

/* ---- SPF and DMARC ---- */

export type SpfAll = "fail" | "softfail" | "neutral" | "pass" | null;

export interface SpfReading {
  found: boolean;
  record?: string;
  /** How the record ends: -all, ~all, ?all or +all. */
  all: SpfAll;
  /** More than one v=spf1 record is a permanent SPF error. */
  multiple: boolean;
  /** The record tells receivers to doubt servers that are not on the list. */
  strict: boolean;
}

export interface DmarcReading {
  found: boolean;
  record?: string;
  /** The policy that counts for the name asked about. */
  policy: string | null;
  /** The name the record was found at, e.g. _dmarc.example.com. */
  foundAt: string | null;
  /** True when the record comes from a parent domain. */
  inherited: boolean;
  /** Receivers are asked to block or set aside forged mail. */
  blocks: boolean;
}

export interface Findings {
  goodPoints: string[];
  issues: string[];
}

function parseSpfAll(record: string): SpfAll {
  const match = record.toLowerCase().match(/(?:^|\s)([-~?+]?)all(?:\s|$)/);
  if (!match) return null;
  return ({ "-": "fail", "~": "softfail", "?": "neutral" } as const)[match[1] as "-"] ?? "pass";
}

export function readSpf(txtRecords: string[]): SpfReading {
  const records = txtRecords.filter((r) => /^v=spf1(\s|$)/i.test(r));
  const record = records[0];
  if (record === undefined) return { found: false, all: null, multiple: false, strict: false };
  const all = parseSpfAll(record);
  const multiple = records.length > 1;
  // A record can hand over to another one, which then decides the ending.
  const handsOver = all === null && /\sredirect=/i.test(record);
  return { found: true, record, all, multiple, strict: !multiple && (all === "fail" || all === "softfail" || handsOver) };
}

/** `answers`: the TXT records per name, the domain itself first and its parents after. */
export function readDmarc(answers: { name: string; txt: string[] }[]): DmarcReading {
  for (const [i, { name, txt }] of answers.entries()) {
    const record = txt.find((r) => /^v=dmarc1(\s|;|$)/i.test(r));
    if (!record) continue;
    const tag = (key: string) => record.toLowerCase().match(new RegExp(`;\\s*${key}\\s*=\\s*([a-z]+)`))?.[1] ?? null;
    const inherited = i > 0;
    // A subdomain follows the sp tag of its parent when there is one.
    const policy = (inherited ? tag("sp") : null) ?? tag("p");
    return { found: true, record, policy, foundAt: name, inherited, blocks: policy === "reject" || policy === "quarantine" };
  }
  return { found: false, policy: null, foundAt: null, inherited: false, blocks: false };
}

export function spfFindings(spf: SpfReading): Findings {
  const good = (text: string) => ({ goodPoints: [text], issues: [] });
  const issue = (text: string) => ({ goodPoints: [], issues: [text] });
  if (spf.multiple) return issue("More than one SPF record. Receivers treat that as an SPF error, merge them into one");
  if (!spf.found) return issue("No SPF record, so receivers cannot tell which servers may send for this domain");
  if (spf.all === "pass") return issue("SPF ends in +all, which allows every server on the internet");
  if (spf.all === "neutral") return issue("SPF ends in ?all, which gives receivers no opinion on other servers");
  if (spf.all === "fail") return good("SPF record found, ending in -all (hard fail)");
  if (spf.all === "softfail") return good("SPF record found, ending in ~all (soft fail)");
  if (spf.strict) return good("SPF record found, it points to another SPF record");
  return issue("SPF record found, but it has no ending such as ~all or -all, so other servers are not ruled out");
}

export function dmarcFindings(dmarc: DmarcReading): Findings {
  const from = dmarc.inherited ? `, inherited from ${dmarc.foundAt}` : "";
  if (!dmarc.found) {
    return { goodPoints: [], issues: ["No DMARC record, receivers get no policy for mail that fails SPF and DKIM"] };
  }
  if (dmarc.blocks) return { goodPoints: [`DMARC policy is ${dmarc.policy}${from}`], issues: [] };
  return {
    goodPoints: [],
    issues: [
      dmarc.policy === "none"
        ? `DMARC record found with policy none${from}, which does not block spoofed mail`
        : `DMARC record found without a policy receivers can use${from}`,
    ],
  };
}

/* ---- MX ---- */

/** RFC 7505: a single MX of "." (Node gives an empty name) says the domain takes no mail. */
export function isNullMx(mx: { exchange: string }[]): boolean {
  return mx.length > 0 && mx.every((m) => m.exchange === "" || m.exchange === ".");
}

/** RFC 5321: without MX records, the domain's own address is the mail server. */
export function noMxText(hasAddress: boolean): string {
  return hasAddress
    ? "No MX records. Mail goes to the address of the domain itself, if anything there accepts it"
    : "No MX records and no address, so the domain cannot receive email";
}

/* ---- CAA ---- */

/** Node gives { critical, issue: "ca.org" }, and from version 24 also type: "CAA". */
export function readCaa(record: object): { critical: number; tag: string; value: string } {
  const fields = record as Record<string, unknown>;
  const tag = Object.keys(fields).find((k) => k !== "critical" && k !== "type") ?? "unknown";
  return { critical: Number(fields.critical) || 0, tag, value: String(fields[tag] ?? "") };
}

/* ---- Grades ---- */

export function gradeOf(points: number, possible: number): string {
  const score = possible > 0 ? Math.round((points / possible) * 100) : 0;
  if (score >= 90) return "A+";
  if (score >= 75) return "A";
  if (score >= 60) return "B";
  if (score >= 45) return "C";
  if (score >= 25) return "D";
  return "F";
}

export interface DnsFacts {
  /** A host below the registered domain. It has no zone of its own, so NS and SOA do not count. */
  isSubdomain: boolean;
  ipv4: number;
  ipv6: number;
  ns: number;
  hasSoa: boolean;
  mx: number;
  nullMx: boolean;
  spf: SpfReading;
  dmarc: DmarcReading;
  /** Records on the name or, as the CAA rules say, on the nearest parent. */
  caa: { count: number; foundAt: string | null; inherited: boolean };
}

export function gradeDns(f: DnsFacts): Findings & { grade: string } {
  const goodPoints: string[] = [];
  const issues: string[] = [];
  let points = 0;
  let possible = 0;
  const score = (got: number, of: number, findings: Findings) => {
    points += got;
    possible += of;
    goodPoints.push(...findings.goodPoints);
    issues.push(...findings.issues);
  };
  const yesNo = (ok: boolean, of: number, good: string, bad: string) =>
    score(ok ? of : 0, of, ok ? { goodPoints: [good], issues: [] } : { goodPoints: [], issues: [bad] });

  yesNo(f.ipv4 > 0, 20, "IPv4 address records found", "No A records (IPv4)");
  yesNo(f.ipv6 > 0, 5, "IPv6 support (AAAA records)", "No AAAA records, no IPv6 support");

  if (!f.isSubdomain || f.ns > 0) {
    if (f.ns === 1) score(10, 20, { goodPoints: [], issues: ["Only one nameserver, add redundancy"] });
    else yesNo(f.ns > 0, 20, `${f.ns} nameservers for redundancy`, "No NS records found");
  }
  if (!f.isSubdomain || f.hasSoa) yesNo(f.hasSoa, 5, "SOA record present", "No SOA record found");

  // A host such as www is no mail domain. Judge its mail only when it has any.
  const mailHost = !f.isSubdomain || f.mx > 0 || f.spf.found;
  if (!f.isSubdomain || f.mx > 0) {
    yesNo(
      f.mx > 0,
      15,
      f.nullMx ? "Accepts no email (null MX)" : "Mail servers configured (MX)",
      noMxText(f.ipv4 + f.ipv6 > 0),
    );
  }
  if (mailHost) score(f.spf.strict ? 15 : f.spf.found && !f.spf.multiple && f.spf.all !== "pass" ? 5 : 0, 15, spfFindings(f.spf));
  score(f.dmarc.blocks ? 10 : f.dmarc.found ? 5 : 0, 10, dmarcFindings(f.dmarc));
  yesNo(
    f.caa.count > 0,
    10,
    `CAA records limit which CAs may issue certificates${f.caa.inherited ? `, inherited from ${f.caa.foundAt}` : ""}`,
    "No CAA records, any CA can issue certificates",
  );

  return { grade: gradeOf(points, possible), goodPoints, issues };
}

/* ---- Nameservers ---- */

// `anycast: true` marks providers that announce their nameserver addresses
// from many locations at once. For those, addresses that sit close together
// are not one physical network. A pattern with a dot is a domain and matches
// the end of the host name, the others match anywhere in it.
const DNS_PROVIDERS: { name: string; patterns: string[]; anycast?: boolean }[] = [
  { name: "Cloudflare", patterns: ["cloudflare.com", "foundationdns.com", "foundationdns.net", "foundationdns.org"], anycast: true },
  { name: "AWS Route 53", patterns: ["awsdns"], anycast: true },
  { name: "Google Cloud DNS", patterns: ["googledomains.com", "google.com", "googledns"], anycast: true },
  { name: "Azure DNS", patterns: ["azure-dns"], anycast: true },
  { name: "GoDaddy", patterns: ["domaincontrol.com", "godaddy.com"] },
  { name: "Namecheap", patterns: ["registrar-servers.com", "namecheaphosting.com"] },
  { name: "NS1", patterns: ["nsone.net"], anycast: true },
  { name: "DNSimple", patterns: ["dnsimple.com", "dnsimple-edge"], anycast: true },
  { name: "DNS Made Easy", patterns: ["dnsmadeeasy.com"], anycast: true },
  { name: "Akamai / Edge DNS", patterns: ["akam.net", "akamaiedge.net", "akadns.net"], anycast: true },
  { name: "UltraDNS", patterns: ["ultradns"], anycast: true },
  { name: "Vercel", patterns: ["vercel-dns.com"], anycast: true }, // in NS1's address range
  { name: "Netlify", patterns: ["netlify.com"] },
  { name: "DigitalOcean", patterns: ["digitalocean.com"], anycast: true },
  { name: "Linode", patterns: ["linode.com"] },
  { name: "Hetzner", patterns: ["hetzner.com", "hetzner.de", "your-server.de"] },
  { name: "OVH", patterns: ["ovh.net"] },
  { name: "Gandi", patterns: ["gandi.net"] },
  { name: "Hover", patterns: ["hover.com"] },
  { name: "Name.com", patterns: ["name.com"] },
  { name: "Squarespace", patterns: ["squarespacedns.com"] },
  { name: "Wix", patterns: ["wixdns.net"] },
  { name: "Shopify", patterns: ["shopifydns.com"] },
  { name: "WP Engine", patterns: ["wpengine.com"] },
  { name: "Kinsta", patterns: ["kinsta.com"] },
  { name: "Bluehost", patterns: ["bluehost.com"] },
  { name: "HostGator", patterns: ["hostgator.com"] },
  { name: "SiteGround", patterns: ["siteground.com", "siteground.net", "sgvps.net"], anycast: true }, // in Google's address range
  { name: "Hostinger", patterns: ["hostinger.com", "dns-parking.com"] },
  { name: "Porkbun", patterns: ["porkbun.com"] },
  { name: "Dynadot", patterns: ["dynadot.com"] },
  { name: "Rackspace", patterns: ["rackspace.com"] },
  { name: "Oracle Cloud (Dyn)", patterns: ["dynect.net", "oraclecloud.net"], anycast: true },
  { name: "ClouDNS", patterns: ["cloudns.net"], anycast: true },
  { name: "deSEC", patterns: ["desec.io"], anycast: true },
  { name: "Bunny DNS", patterns: ["bunny.net"], anycast: true },
  { name: "IANA / Root", patterns: ["iana-servers.net"] },
];

export function dnsProviderOf(host: string): { name: string; anycast: boolean } | null {
  const match = DNS_PROVIDERS.find((p) =>
    p.patterns.some((x) => (x.includes(".") ? host === x || host.endsWith(`.${x}`) : host.includes(x))),
  );
  return match ? { name: match.name, anycast: match.anycast === true } : null;
}

export interface NameserverFacts {
  host: string;
  ipv4: string[];
  ipv6: string[];
  provider: string | null;
  anycast: boolean;
}

/** IPv4 /16 prefixes, a rough sign of different networks. */
export function countNetworks(servers: NameserverFacts[]): number {
  return new Set(servers.flatMap((ns) => ns.ipv4.map((ip) => ip.split(".").slice(0, 2).join(".")))).size;
}

/** The domains the nameservers are named under. */
export function nameserverDomains(servers: NameserverFacts[]): string[] {
  return [...new Set(servers.map((ns) => registeredName(ns.host) ?? ns.host))];
}

export function gradeNameservers(
  servers: NameserverFacts[],
  soaPrimary: string | null,
): Findings & { grade: string; notes: string[] } {
  const goodPoints: string[] = [];
  const issues: string[] = [];
  const notes: string[] = [];
  let points = 0;

  // Redundancy, the most important property (30 points).
  if (servers.length >= 2) {
    points += 30;
    goodPoints.push(`${servers.length} nameservers listed for this domain`);
  } else {
    points += 10;
    issues.push("Only one nameserver, a single point of failure for the whole domain");
  }

  // Every nameserver name needs an address (20 points).
  const nameless = servers.filter((ns) => ns.ipv4.length + ns.ipv6.length === 0);
  if (nameless.length === 0) {
    points += 20;
    goodPoints.push("Every nameserver hostname resolves to an IP address");
  } else {
    issues.push(
      `${nameless.length} nameserver${nameless.length > 1 ? "s" : ""} did not resolve to an IP address (${nameless.map((ns) => ns.host).join(", ")})`,
    );
  }

  // IPv6 (15 points).
  if (servers.some((ns) => ns.ipv6.length > 0)) {
    points += 15;
    goodPoints.push("At least one nameserver has an IPv6 address");
  } else {
    issues.push("No nameserver has an IPv6 address, IPv6-only resolvers cannot reach your DNS directly");
  }

  // Separate networks (15 points). One /16 is a hint, and no proof, of one network.
  const networks = countNetworks(servers);
  if (networks >= 2) {
    points += 15;
    goodPoints.push(`Nameservers span ${networks} distinct IPv4 networks`);
  } else if (servers.every((ns) => ns.anycast)) {
    points += 15;
    const names = [...new Set(servers.map((ns) => ns.provider))].join(" and ");
    goodPoints.push(`Nameserver addresses sit close together, but ${names} announces them from many locations (anycast), so that is not one physical network`);
  } else if (servers.length >= 2 && networks === 1) {
    points += 5;
    issues.push("All nameservers sit in the same IPv4 /16, they may share one network");
  }

  // Names under more than one domain (10 points). One is common and no fault.
  const domains = nameserverDomains(servers);
  if (domains.length >= 2) {
    points += 10;
    goodPoints.push(`Delegation spread across ${domains.length} nameserver domains`);
  } else if (servers.length >= 2) {
    points += 5;
    goodPoints.push(`All nameservers under ${domains[0]}`);
  }

  // SOA (10 points). A primary outside the list is often left out on purpose.
  if (soaPrimary === null) {
    issues.push("No SOA record found, the zone is missing its start-of-authority data");
  } else if (servers.some((ns) => ns.host === soaPrimary)) {
    points += 10;
    goodPoints.push("SOA primary nameserver matches the NS record set");
  } else {
    points += 10;
    notes.push(
      `SOA lists ${soaPrimary} as primary, and it is not in the NS records. That is either a hidden primary, kept out of the list on purpose, or a leftover from a past migration`,
    );
  }

  return { grade: gradeOf(points, 100), goodPoints, issues, notes };
}
