import Link from "next/link";
import { PageSection, SectionContent } from "@/components/PageLayout";

// Crawlable cross-links between the free tools, plus the one product page that
// continues what each tool checks. Before this, the tool pages linked only to
// blog posts and the home page, so neither the sibling tools nor the feature
// pages got a contextual link from the pages that earn the search traffic.

type ToolHref =
  | "/tools/client-site-checker"
  | "/tools/uptime-checker"
  | "/tools/api-status-checker"
  | "/tools/ssl-checker"
  | "/tools/domain-expiration-checker"
  | "/tools/dns-checker"
  | "/tools/nameserver-lookup"
  | "/tools/mx-lookup"
  | "/tools/redirect-checker"
  | "/tools/ping-test";

interface LinkCard {
  href: string;
  title: string;
  body: string;
}

const TOOLS: Record<ToolHref, { title: string; body: string }> = {
  "/tools/client-site-checker": {
    title: "Client Site Checker",
    body: "For agencies: paste a portfolio page and see which client sites fail. Up to 30 at a time.",
  },
  "/tools/uptime-checker": {
    title: "Website Uptime Checker",
    body: "Is the site up right now? One request, graded on DNS, SSL, redirects, response time and security headers.",
  },
  "/tools/api-status-checker": {
    title: "API Status Checker",
    body: "Status code, response time, security headers and CORS for any endpoint.",
  },
  "/tools/ssl-checker": {
    title: "SSL Checker",
    body: "Certificate validity, issuer, chain and days until expiry for any host.",
  },
  "/tools/domain-expiration-checker": {
    title: "Domain Expiry Checker",
    body: "Expiry date, days remaining, registrar and status codes from RDAP and WHOIS.",
  },
  "/tools/dns-checker": {
    title: "DNS Lookup",
    body: "Every record type for a domain: A, AAAA, MX, NS, TXT, SOA, CAA and CNAME.",
  },
  "/tools/nameserver-lookup": {
    title: "Nameserver Lookup",
    body: "The nameservers for a domain, the IPs behind them and who runs the DNS.",
  },
  "/tools/mx-lookup": {
    title: "MX Record Lookup",
    body: "Mail servers with their priority, the mail provider, and whether SPF and DMARC are set.",
  },
  "/tools/redirect-checker": {
    title: "Redirect Checker",
    body: "Every hop of a redirect chain with its status code, Location header and timing.",
  },
  "/tools/ping-test": {
    title: "Ping Test",
    body: "Latency, packet loss and jitter to any host or IP.",
  },
};

const UPTIME_FEATURE: LinkCard = {
  href: "/free-uptime-monitor",
  title: "Free uptime monitoring",
  body: "Run the check on a schedule instead of by hand: 50 monitors at 5-minute intervals on the free plan, with alerts when one fails.",
};

const DOMAIN_FEATURE: LinkCard = {
  href: "/domain-intelligence",
  title: "Domain expiration monitoring",
  body: "Automatic expiry tracking for your domains, with alerts 30, 14, 7 and 1 day before the registration runs out. On Nano and Pro.",
};

const RELATED: Record<ToolHref, { tools: ToolHref[]; feature: LinkCard }> = {
  "/tools/client-site-checker": {
    tools: ["/tools/uptime-checker", "/tools/ssl-checker", "/tools/domain-expiration-checker"],
    feature: {
      href: "/agencies",
      title: "Monitoring for web agencies",
      body: "Watch every client site, with a status page and a monthly report per client on Pro.",
    },
  },
  "/tools/uptime-checker": {
    tools: ["/tools/client-site-checker", "/tools/ssl-checker", "/tools/redirect-checker"],
    feature: UPTIME_FEATURE,
  },
  "/tools/api-status-checker": {
    tools: ["/tools/uptime-checker", "/tools/redirect-checker", "/tools/ssl-checker"],
    feature: UPTIME_FEATURE,
  },
  "/tools/ssl-checker": {
    tools: ["/tools/domain-expiration-checker", "/tools/uptime-checker", "/tools/dns-checker"],
    feature: {
      href: "/ssl-monitoring",
      title: "SSL certificate monitoring",
      body: "Certificate validity and expiry checked automatically, with an alert before a certificate runs out.",
    },
  },
  "/tools/domain-expiration-checker": {
    tools: ["/tools/nameserver-lookup", "/tools/dns-checker", "/tools/ssl-checker"],
    feature: DOMAIN_FEATURE,
  },
  "/tools/dns-checker": {
    tools: ["/tools/mx-lookup", "/tools/nameserver-lookup", "/tools/domain-expiration-checker"],
    feature: DOMAIN_FEATURE,
  },
  "/tools/nameserver-lookup": {
    tools: ["/tools/dns-checker", "/tools/mx-lookup", "/tools/domain-expiration-checker"],
    feature: DOMAIN_FEATURE,
  },
  "/tools/mx-lookup": {
    tools: ["/tools/dns-checker", "/tools/nameserver-lookup", "/tools/domain-expiration-checker"],
    feature: DOMAIN_FEATURE,
  },
  "/tools/redirect-checker": {
    tools: ["/tools/uptime-checker", "/tools/api-status-checker", "/tools/ssl-checker"],
    feature: UPTIME_FEATURE,
  },
  "/tools/ping-test": {
    tools: ["/tools/uptime-checker", "/tools/dns-checker", "/tools/api-status-checker"],
    feature: {
      href: "/icmp-monitoring",
      title: "ICMP ping monitoring",
      body: "Ping a host on a schedule and track uptime and round-trip latency, with alerts when it stops answering.",
    },
  },
};

// Tools whose visitors watch a site or an endpoint, and may already use another
// monitor for it. They get the three "moving here" pages as text links.
const SHOWS_SWITCH_LINKS: ToolHref[] = [
  "/tools/client-site-checker",
  "/tools/uptime-checker",
  "/tools/api-status-checker",
  "/tools/ping-test",
];

const SWITCH_LINKS = [
  { href: "/compare/uptimerobot", label: "UptimeRobot" },
  { href: "/compare/pingdom", label: "Pingdom" },
  { href: "/compare/cronhub", label: "Cronhub" },
];

export function RelatedTools({ current }: { current: ToolHref }) {
  const { tools, feature } = RELATED[current];
  const cards: LinkCard[] = [
    ...tools.map((href) => ({ href, ...TOOLS[href] })),
    feature,
  ];

  return (
    <PageSection>
      <SectionContent size="md" className="py-16 sm:py-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
          Related Tools
        </h2>
        <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
          The checks people run next, and the monitor that runs them for you.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
            >
              <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                {card.title}
              </h3>
              <p className="text-sm text-muted-foreground">{card.body}</p>
            </Link>
          ))}
        </div>
        {SHOWS_SWITCH_LINKS.includes(current) && (
          <p className="mt-10 text-center text-sm text-muted-foreground max-w-xl mx-auto">
            Do you pay for another monitor already? See prices and how to move from{" "}
            {SWITCH_LINKS.map((link, i) => (
              <span key={link.href}>
                {i > 0 && (i === SWITCH_LINKS.length - 1 ? " or " : ", ")}
                <Link href={link.href} className="underline underline-offset-2 hover:text-foreground transition-colors">
                  {link.label}
                </Link>
              </span>
            ))}
            .
          </p>
        )}
      </SectionContent>
    </PageSection>
  );
}
