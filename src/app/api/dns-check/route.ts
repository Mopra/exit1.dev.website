import dns from "dns";
import { NextRequest, NextResponse } from "next/server";
import { gradeDns, isNullMx, readCaa, readDmarc, readSpf, type DmarcReading, type SpfReading } from "@/lib/dnsRules";
import { parentNames, readHost } from "@/lib/hostInput";
import { rateLimit } from "@/lib/rateLimit";

export const maxDuration = 30;

// ── Types ────────────────────────────────────────────────────────────

interface DnsCheckResult {
  domain: string;
  responseTimeMs: number;
  records: {
    a: { address: string; ttl: number }[];
    aaaa: { address: string; ttl: number }[];
    cname: string[];
    mx: { priority: number; exchange: string }[];
    ns: string[];
    txt: string[];
    soa: {
      nsname: string;
      hostmaster: string;
      serial: number;
      refresh: number;
      retry: number;
      expire: number;
      minttl: number;
    } | null;
    caa: { critical: number; tag: string; value: string }[];
  };
  /** The parent domain the CAA records come from, when the name has none itself. */
  caaInheritedFrom: string | null;
  /** True for a host below the registered domain, such as www.example.com. */
  isSubdomain: boolean;
  totalRecords: number;
  emailSecurity: {
    spf: SpfReading;
    dmarc: DmarcReading;
    hasMx: boolean;
    /** RFC 7505 null MX: the domain states that it accepts no email. */
    nullMx: boolean;
  };
  grade: string;
  goodPoints: string[];
  issues: string[];
}

// ── Helpers ──────────────────────────────────────────────────────────

async function safeResolve<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

// ── Route Handler ────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "dns-check", { limit: 20 });
  if (limited) return limited;

  try {
    const body = await request.json();
    const input = body.domain || body.url;

    if (!input || typeof input !== "string") {
      return NextResponse.json({ error: "Domain is required" }, { status: 400 });
    }

    const domain = readHost(input);
    if (!domain) {
      return NextResponse.json({ error: "Invalid domain name" }, { status: 400 });
    }

    const start = Date.now();

    // Resolve all record types in parallel
    const [aRes, aaaaRes, cnameRes, mxRes, nsRes, txtRes, soaRes, caaRes] =
      await Promise.all([
        safeResolve(() => dns.promises.resolve4(domain, { ttl: true })),
        safeResolve(() => dns.promises.resolve6(domain, { ttl: true })),
        safeResolve(() => dns.promises.resolveCname(domain)),
        safeResolve(() => dns.promises.resolveMx(domain)),
        safeResolve(() => dns.promises.resolveNs(domain)),
        safeResolve(() => dns.promises.resolveTxt(domain)),
        safeResolve(() => dns.promises.resolveSoa(domain)),
        safeResolve(() => dns.promises.resolveCaa(domain)),
      ]);

    // DMARC and CAA rules are inherited, so the parents are asked too: the
    // nearest name with a record decides.
    const parents = parentNames(domain);
    const [dmarcAnswers, parentCaa] = await Promise.all([
      Promise.all(
        [domain, ...parents].map(async (name) => ({
          name: `_dmarc.${name}`,
          txt: ((await safeResolve(() => dns.promises.resolveTxt(`_dmarc.${name}`))) || []).map((r) => r.join("")),
        }))
      ),
      Promise.all(
        parents.map(async (name) => ({
          name,
          caa: (caaRes?.length ? null : await safeResolve(() => dns.promises.resolveCaa(name))) || [],
        }))
      ),
    ]);
    const inheritedCaa = parentCaa.find((p) => p.caa.length > 0);

    const responseTimeMs = Date.now() - start;

    // Process TXT records (each record is an array of chunks)
    const txtRecords = (txtRes || []).map((r) => r.join(""));

    const caaRecords = (caaRes?.length ? caaRes : (inheritedCaa?.caa ?? [])).map(readCaa);

    const records: DnsCheckResult["records"] = {
      a: (aRes as { address: string; ttl: number }[]) || [],
      aaaa: (aaaaRes as { address: string; ttl: number }[]) || [],
      cname: cnameRes || [],
      mx: isNullMx(mxRes || []) ? [] : (mxRes || []).sort((a, b) => a.priority - b.priority),
      ns: (nsRes || []).map((n) => n.toLowerCase()),
      txt: txtRecords,
      soa: soaRes || null,
      caa: caaRecords,
    };

    const nullMx = isNullMx(mxRes || []);
    const ownCaa = inheritedCaa ? 0 : records.caa.length;

    const totalRecords =
      records.a.length +
      records.aaaa.length +
      records.cname.length +
      (nullMx ? 1 : records.mx.length) +
      records.ns.length +
      records.txt.length +
      (records.soa ? 1 : 0) +
      ownCaa;

    if (totalRecords === 0) {
      return NextResponse.json(
        {
          error:
            "No DNS records found. The domain may not exist or is not resolvable.",
        },
        { status: 404 }
      );
    }

    const emailSecurity: DnsCheckResult["emailSecurity"] = {
      spf: readSpf(txtRecords),
      dmarc: readDmarc(dmarcAnswers),
      hasMx: records.mx.length > 0,
      nullMx,
    };

    const { grade, goodPoints, issues } = gradeDns({
      isSubdomain: parents.length > 0,
      ipv4: records.a.length,
      ipv6: records.aaaa.length,
      ns: records.ns.length,
      hasSoa: records.soa !== null,
      mx: nullMx ? 1 : records.mx.length,
      nullMx,
      spf: emailSecurity.spf,
      dmarc: emailSecurity.dmarc,
      caa: { count: records.caa.length, foundAt: inheritedCaa?.name ?? null, inherited: !!inheritedCaa },
    });

    const result: DnsCheckResult = {
      domain,
      responseTimeMs,
      records,
      caaInheritedFrom: inheritedCaa?.name ?? null,
      isSubdomain: parents.length > 0,
      totalRecords,
      emailSecurity,
      grade,
      goodPoints,
      issues,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: `DNS lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 }
    );
  }
}
