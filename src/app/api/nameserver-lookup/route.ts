import dns from "dns";
import { NextRequest, NextResponse } from "next/server";
import { countNetworks, dnsProviderOf, gradeNameservers, nameserverDomains } from "@/lib/dnsRules";
import { readHost, registeredName, withoutWebName } from "@/lib/hostInput";
import { rateLimit } from "@/lib/rateLimit";

export const maxDuration = 30;

// Nameserver-focused lookup. /api/dns-check already returns an `ns` array, but
// this route answers the questions someone searching "nameserver lookup" or
// "check nameservers" actually has: who runs my DNS, is the delegation
// redundant, does every nameserver have an address, and does SOA
// agree with the NS set. It never contacts the nameservers themselves.

// ── Types ────────────────────────────────────────────────────────────

interface NameserverEntry {
  host: string;
  ipv4: string[];
  ipv6: string[];
  /** False when the nameserver hostname itself has no A/AAAA record. */
  resolves: boolean;
  provider: string | null;
  /** True when the provider announces its nameserver addresses via anycast. */
  anycast: boolean;
}

interface NameserverLookupResult {
  domain: string;
  responseTimeMs: number;
  nameservers: NameserverEntry[];
  soa: {
    nsname: string;
    hostmaster: string;
    serial: number;
    refresh: number;
    retry: number;
    expire: number;
    minttl: number;
  } | null;
  /** Whether the SOA primary nameserver appears in the NS record set. */
  soaMatchesNs: boolean;
  /** Detected DNS providers, most nameservers first. */
  providers: string[];
  /** Distinct registrable parents of the nameserver hostnames. */
  parentDomains: string[];
  /** Distinct IPv4 /16 networks across all nameservers. */
  distinctNetworks: number;
  grade: string;
  goodPoints: string[];
  issues: string[];
  /** Things worth knowing that are no fault. */
  notes: string[];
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

// Bounds the fan-out of per-nameserver A/AAAA lookups.
const MAX_NAMESERVERS = 12;

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "nameserver-lookup", { limit: 20 });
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

    const start = Date.now();

    // Nameservers belong to a domain, not to a host such as www. A subdomain
    // can have its own, so it is asked first, and then the registered domain.
    let domain = withoutWebName(host);
    let nsRes = await safeResolve(() => dns.promises.resolveNs(domain));
    const registered = registeredName(domain);
    if (!nsRes?.length && registered && registered !== domain) {
      domain = registered;
      nsRes = await safeResolve(() => dns.promises.resolveNs(registered));
    }
    const soaRes = await safeResolve(() => dns.promises.resolveSoa(domain));

    const nsHosts = (nsRes || [])
      .map((n) => n.toLowerCase().replace(/\.$/, ""))
      .filter(Boolean)
      .sort()
      .slice(0, MAX_NAMESERVERS);

    if (nsHosts.length === 0) {
      return NextResponse.json(
        {
          error:
            "No nameservers found. The domain may not exist, may not be delegated, or its registry may not be responding.",
        },
        { status: 404 }
      );
    }

    // Resolve each nameserver hostname to its addresses.
    const nameservers: NameserverEntry[] = await Promise.all(
      nsHosts.map(async (host) => {
        const [v4, v6] = await Promise.all([
          safeResolve(() => dns.promises.resolve4(host)),
          safeResolve(() => dns.promises.resolve6(host)),
        ]);
        const ipv4 = v4 || [];
        const ipv6 = v6 || [];
        const detected = dnsProviderOf(host);
        return {
          host,
          ipv4,
          ipv6,
          resolves: ipv4.length > 0 || ipv6.length > 0,
          provider: detected?.name ?? null,
          anycast: detected?.anycast ?? false,
        };
      })
    );

    const responseTimeMs = Date.now() - start;

    const soa = soaRes || null;
    const soaPrimary = soa?.nsname?.toLowerCase().replace(/\.$/, "") ?? null;
    const soaMatchesNs = !!soaPrimary && nsHosts.includes(soaPrimary);

    const parentDomains = nameserverDomains(nameservers);

    const providers = [
      ...new Set(
        nameservers
          .map((ns) => ns.provider)
          .filter((p): p is string => p !== null)
      ),
    ];

    const { grade, goodPoints, issues, notes } = gradeNameservers(nameservers, soaPrimary);

    const result: NameserverLookupResult = {
      domain,
      responseTimeMs,
      nameservers,
      soa,
      soaMatchesNs,
      providers,
      parentDomains,
      distinctNetworks: countNetworks(nameservers),
      grade,
      goodPoints,
      issues,
      notes,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error: `Nameserver lookup failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 }
    );
  }
}
