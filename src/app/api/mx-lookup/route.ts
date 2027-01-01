import dns from "dns";
import net from "net";
import { NextRequest, NextResponse } from "next/server";
import {
  dmarcFindings,
  isNullMx,
  noMxText,
  readDmarc,
  readSpf,
  spfFindings,
  type DmarcReading,
  type SpfReading,
} from "@/lib/dnsRules";
import { parentNames, readHost, withoutWebName } from "@/lib/hostInput";
import { rateLimit } from "@/lib/rateLimit";

export const maxDuration = 30;

// Mail-focused lookup. /api/dns-check already returns an `mx` array, but this
// route answers what someone searching "mx record lookup" wants next: which
// provider handles the mail, does every mail server resolve, and are SPF and
// DMARC in place. It only sends DNS queries, it never connects to a mail server.

// Types

interface MxEntry {
  priority: number;
  exchange: string;
  ipv4: string[];
  ipv6: string[];
  /** False when the mail server hostname has no A or AAAA record. */
  resolves: boolean;
  /** True when the hostname is an alias (CNAME), which RFC 2181 forbids for MX. */
  isCname: boolean;
  /** True when the record holds an IP address instead of a hostname. */
  isIpLiteral: boolean;
  provider: string | null;
  providerKind: ProviderKind | null;
}

type ProviderKind = "mailbox" | "gateway" | "forwarding" | "sending";

interface MxLookupResult {
  domain: string;
  responseTimeMs: number;
  mx: MxEntry[];
  /** RFC 7505 null MX: the domain states that it accepts no email. */
  nullMx: boolean;
  /** Detected mail providers, in priority order. */
  providers: { name: string; kind: ProviderKind }[];
  /** With no MX, mail goes to the domain's own A or AAAA record instead. */
  hasAddressFallback: boolean;
  spf: SpfReading;
  dmarc: DmarcReading;
  goodPoints: string[];
  issues: string[];
}

// Provider fingerprints

// Matched against the mail server hostname as a domain suffix. The first match
// wins. `kind` separates where the mailboxes live from filters in front of them.
const PROVIDERS: { name: string; kind: ProviderKind; suffixes: string[] }[] = [
  { name: "Google Workspace or Gmail", kind: "mailbox", suffixes: ["google.com", "googlemail.com"] },
  { name: "Microsoft 365", kind: "mailbox", suffixes: ["protection.outlook.com", "outlook.com", "mx.microsoft"] },
  { name: "Proton Mail", kind: "mailbox", suffixes: ["protonmail.ch"] },
  { name: "Zoho Mail", kind: "mailbox", suffixes: ["zoho.com", "zoho.eu", "zoho.in", "zoho.com.au", "zohomail.com"] },
  { name: "Fastmail", kind: "mailbox", suffixes: ["messagingengine.com"] },
  { name: "iCloud Mail", kind: "mailbox", suffixes: ["icloud.com"] },
  { name: "Yahoo Mail", kind: "mailbox", suffixes: ["yahoodns.net"] },
  { name: "Yandex Mail", kind: "mailbox", suffixes: ["yandex.net", "yandex.ru"] },
  { name: "Mail.ru", kind: "mailbox", suffixes: ["mail.ru"] },
  { name: "Amazon WorkMail", kind: "mailbox", suffixes: ["awsapps.com"] },
  // WorkMail takes mail at the same host names as SES.
  { name: "Amazon SES or WorkMail", kind: "sending", suffixes: ["amazonaws.com"] },
  { name: "Rackspace Email", kind: "mailbox", suffixes: ["emailsrvr.com"] },
  { name: "GoDaddy Email", kind: "mailbox", suffixes: ["secureserver.net"] },
  { name: "Namecheap Private Email", kind: "mailbox", suffixes: ["privateemail.com"] },
  { name: "Namecheap Email Forwarding", kind: "forwarding", suffixes: ["registrar-servers.com"] },
  { name: "Titan Email", kind: "mailbox", suffixes: ["titan.email"] },
  { name: "Hostinger Email", kind: "mailbox", suffixes: ["hostinger.com"] },
  { name: "IONOS", kind: "mailbox", suffixes: ["ionos.com", "ionos.de", "ionos.co.uk", "kundenserver.de", "1and1.com"] },
  { name: "OVHcloud", kind: "mailbox", suffixes: ["ovh.net", "mail.ovh.ca"] },
  { name: "Gandi", kind: "mailbox", suffixes: ["gandi.net"] },
  { name: "Migadu", kind: "mailbox", suffixes: ["migadu.com"] },
  { name: "Tuta", kind: "mailbox", suffixes: ["tutanota.de"] },
  { name: "mailbox.org", kind: "mailbox", suffixes: ["mailbox.org"] },
  { name: "Posteo", kind: "mailbox", suffixes: ["posteo.de"] },
  { name: "Runbox", kind: "mailbox", suffixes: ["runbox.com"] },
  { name: "one.com", kind: "mailbox", suffixes: ["one.com"] },
  { name: "Cloudflare Email Routing", kind: "forwarding", suffixes: ["mx.cloudflare.net"] },
  { name: "ImprovMX", kind: "forwarding", suffixes: ["improvmx.com"] },
  { name: "Forward Email", kind: "forwarding", suffixes: ["forwardemail.net"] },
  { name: "SimpleLogin", kind: "forwarding", suffixes: ["simplelogin.co"] },
  { name: "Mimecast", kind: "gateway", suffixes: ["mimecast.com", "mimecast.co.za", "mimecast-offshore.com"] },
  { name: "Proofpoint", kind: "gateway", suffixes: ["pphosted.com", "ppe-hosted.com"] },
  { name: "Barracuda", kind: "gateway", suffixes: ["barracudanetworks.com"] },
  { name: "Cisco Secure Email", kind: "gateway", suffixes: ["iphmx.com"] },
  { name: "Trend Micro Email Security", kind: "gateway", suffixes: ["trendmicro.com", "trendmicro.eu"] },
  { name: "Sophos Email", kind: "gateway", suffixes: ["sophos.com"] },
  { name: "Hornetsecurity", kind: "gateway", suffixes: ["hornetsecurity.com"] },
  { name: "Mailgun", kind: "sending", suffixes: ["mailgun.org"] },
  { name: "SendGrid", kind: "sending", suffixes: ["sendgrid.net"] },
];

function detectProvider(host: string): { name: string; kind: ProviderKind } | null {
  for (const p of PROVIDERS) {
    if (p.suffixes.some((s) => host === s || host.endsWith(`.${s}`))) {
      return { name: p.name, kind: p.kind };
    }
  }
  return null;
}

// Helpers

async function safeResolve<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

/**
 * Like safeResolve, but gives up after `ms`. Only for checks the report can do
 * without: some resolvers leave a CNAME query for a provider's mail host
 * unanswered, and the retries held the whole lookup for five seconds.
 */
async function resolveWithin<T>(fn: () => Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([safeResolve(fn), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function buildFindings(r: Omit<MxLookupResult, "goodPoints" | "issues">): {
  goodPoints: string[];
  issues: string[];
} {
  const good: string[] = [];
  const issues: string[] = [];

  if (r.nullMx) {
    good.push("Null MX record: the domain states that it accepts no email");
  } else if (r.mx.length === 0) {
    issues.push(noMxText(r.hasAddressFallback));
  } else {
    good.push(
      `${r.mx.length} MX record${r.mx.length === 1 ? "" : "s"} found${
        r.providers.length > 0 ? `, mail is handled by ${r.providers.map((p) => p.name).join(" and ")}` : ""
      }`
    );

    const ipLiterals = r.mx.filter((m) => m.isIpLiteral);
    const unresolved = r.mx.filter((m) => !m.resolves && !m.isIpLiteral);
    const cnames = r.mx.filter((m) => m.isCname);

    if (ipLiterals.length > 0) {
      issues.push(
        `${ipLiterals.length} MX record${ipLiterals.length > 1 ? "s point" : " points"} at an IP address. An MX record must hold a hostname`
      );
    }
    if (unresolved.length > 0) {
      issues.push(
        `${unresolved.length} mail server${unresolved.length > 1 ? "s do" : " does"} not resolve to an IP address (${unresolved
          .map((m) => m.exchange)
          .join(", ")})`
      );
    }
    if (ipLiterals.length === 0 && unresolved.length === 0) {
      good.push("Every mail server hostname resolves to an IP address");
    }
    if (cnames.length > 0) {
      issues.push(
        `${cnames.length} mail server hostname${cnames.length > 1 ? "s are aliases" : " is an alias"} (CNAME). MX records must point at a name with its own address record`
      );
    }
    if (r.mx.length >= 2) {
      good.push("More than one MX record, so there is a fallback mail server");
    }
  }

  // A domain with a null MX still needs SPF and DMARC to stop spoofing.
  for (const found of [spfFindings(r.spf), dmarcFindings(r.dmarc)]) {
    good.push(...found.goodPoints);
    issues.push(...found.issues);
  }

  return { goodPoints: good, issues };
}

// Route handler

// Bounds the fan-out of per-server lookups.
const MAX_MX = 10;

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "mx-lookup", { limit: 20 });
  if (limited) return limited;

  try {
    const body = await request.json();
    const input = body.domain || body.url;

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "Domain is required" }, { status: 400 });
    }

    const host = readHost(input);
    if (!host) {
      return NextResponse.json({ error: "Invalid domain name" }, { status: 400 });
    }
    // Mail belongs to example.com, also when somebody pastes www.example.com.
    const domain = withoutWebName(host);

    const start = Date.now();
    // A subdomain without its own DMARC record inherits its parent's.
    const dmarcNames = [domain, ...parentNames(domain)].map((name) => `_dmarc.${name}`);

    const [mxRes, txtRes, aRes, aaaaRes, nsRes, soaRes, ...dmarcResults] = await Promise.all([
      safeResolve(() => dns.promises.resolveMx(domain)),
      safeResolve(() => dns.promises.resolveTxt(domain)),
      safeResolve(() => dns.promises.resolve4(domain)),
      safeResolve(() => dns.promises.resolve6(domain)),
      safeResolve(() => dns.promises.resolveNs(domain)),
      safeResolve(() => dns.promises.resolveSoa(domain)),
      ...dmarcNames.map((name) => safeResolve(() => dns.promises.resolveTxt(name))),
    ]);

    const rawMx = (mxRes || []).map((m) => ({
      priority: m.priority,
      exchange: m.exchange.toLowerCase().replace(/\.$/, ""),
    }));

    const nullMx = isNullMx(rawMx);

    const txtRecords = (txtRes || []).map((r) => r.join(""));
    const hasAddressFallback = (aRes?.length ?? 0) > 0 || (aaaaRes?.length ?? 0) > 0;

    const domainExists =
      rawMx.length > 0 ||
      txtRecords.length > 0 ||
      hasAddressFallback ||
      (nsRes?.length ?? 0) > 0 ||
      !!soaRes;

    if (!domainExists) {
      return NextResponse.json(
        {
          error:
            "No DNS records found. The domain may not exist or is not resolvable.",
        },
        { status: 404 }
      );
    }

    const mxHosts = rawMx
      .filter((m) => m.exchange !== "")
      .sort((a, b) => a.priority - b.priority || a.exchange.localeCompare(b.exchange))
      .slice(0, MAX_MX);

    const mx: MxEntry[] = await Promise.all(
      mxHosts.map(async ({ priority, exchange }) => {
        const detected = detectProvider(exchange);
        const base = {
          priority,
          exchange,
          provider: detected?.name ?? null,
          providerKind: detected?.kind ?? null,
        };

        if (net.isIP(exchange) !== 0) {
          return { ...base, ipv4: [], ipv6: [], resolves: false, isCname: false, isIpLiteral: true };
        }

        const [v4, v6, cname] = await Promise.all([
          safeResolve(() => dns.promises.resolve4(exchange)),
          safeResolve(() => dns.promises.resolve6(exchange)),
          resolveWithin(() => dns.promises.resolveCname(exchange), 1500),
        ]);
        const ipv4 = v4 || [];
        const ipv6 = v6 || [];
        return {
          ...base,
          ipv4,
          ipv6,
          resolves: ipv4.length > 0 || ipv6.length > 0,
          isCname: (cname?.length ?? 0) > 0,
          isIpLiteral: false,
        };
      })
    );

    const responseTimeMs = Date.now() - start;

    const providers: { name: string; kind: ProviderKind }[] = [];
    for (const m of mx) {
      if (m.provider && m.providerKind && !providers.some((p) => p.name === m.provider)) {
        providers.push({ name: m.provider, kind: m.providerKind });
      }
    }

    const dmarc = readDmarc(
      dmarcNames.map((name, i) => ({ name, txt: (dmarcResults[i] || []).map((r) => r.join("")) }))
    );

    const partial = {
      domain,
      responseTimeMs,
      mx,
      nullMx,
      providers,
      hasAddressFallback,
      spf: readSpf(txtRecords),
      dmarc,
    };

    const result: MxLookupResult = { ...partial, ...buildFindings(partial) };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: `MX lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 }
    );
  }
}
