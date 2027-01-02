import { Suspense } from "react";
import { Metadata } from "next";
import Link from "next/link";
import StructuredData from "@/components/StructuredData";
import DnsCheckerTool from "./DnsCheckerTool";
import {
  PageShell,
  PageContainer,
  PageSection,
  SectionContent,
} from "@/components/PageLayout";
import { ToolPageHero } from "@/components/ToolPageHero";
import { buildSignupUrl } from "@/lib/cta";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ToolsNav } from "@/components/ToolsNav";
import { RelatedTools } from "@/components/tools/RelatedTools";

// Absolute title (no brand suffix) so the query people type leads and the
// whole title fits in a search result. Set from Search Console, 2026-12-05.
const TITLE = "DNS Checker: Look Up All DNS Records for a Domain, Free";
const DESCRIPTION =
  "Free DNS checker. Look up A, AAAA, MX, NS, TXT, SOA, CAA and CNAME records for any domain, with SPF and DMARC checks and a DNS health grade. No signup.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords:
    "dns checker, dns lookup, free dns lookup, check dns records, dns lookup tool, dns record checker, spf record checker, dmarc checker, dns health check, nslookup online, dns record lookup, caa record check, nameserver lookup",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "https://exit1.dev/tools/dns-checker",
  },
  twitter: {
    title: TITLE,
    description: DESCRIPTION,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/tools/dns-checker",
  },
};

const LAST_UPDATED_ISO = "2027-01-02";
const LAST_UPDATED_DISPLAY = "January 2, 2027";

const howToSteps = [
  {
    name: "Enter a domain",
    text: "Type any domain or full URL: example.com or https://example.com/path. The tool looks up exactly the name you enter, so leave out www if you want the records of the domain itself.",
  },
  {
    name: "Run the lookup",
    text: "Our server asks a DNS resolver for eight record types in parallel: A, AAAA, CNAME, MX, NS, TXT, SOA and CAA, and then for the _dmarc record. DMARC and CAA rules on a parent domain count too.",
  },
  {
    name: "Inspect the report",
    text: "See every record, an email-security analysis (SPF + DMARC), a CAA check, and an overall DNS health grade. Copy, share, or download the report.",
  },
];

const dnsIssues = [
  {
    code: "NXDOMAIN",
    title: "Non-existent domain",
    body: "The DNS resolver returned NXDOMAIN: this name does not exist. Either the domain is not registered, or the subdomain was never created. Check the spelling first. A name that exists but has no record of the type you asked for gives an empty answer, not NXDOMAIN.",
  },
  {
    code: "SERVFAIL",
    title: "Server failure",
    body: "The authoritative nameserver could not produce an answer, usually a DNSSEC validation failure, an unreachable upstream, or a misconfigured zone. Re-check zone data and DNSSEC signing if you have it enabled.",
  },
  {
    code: "No MX record",
    title: "Mail has no server of its own",
    body: "Without MX records, senders fall back to the domain's own A record, and the web server at that address rarely accepts mail. If the domain should receive email, add MX records pointing at your mail provider with appropriate priorities (10, 20, ...).",
  },
  {
    code: "Missing SPF",
    title: "Anyone can spoof email from your domain",
    body: "An SPF TXT record (v=spf1 ...) tells receivers which servers are allowed to send mail as you. Without it, receivers have no list to check a forged sender against and your legitimate mail is more likely to land in spam.",
  },
  {
    code: "Missing DMARC",
    title: "No policy for failed authentication",
    body: "DMARC tells receiving servers what to do with mail that passes neither SPF nor DKIM for your domain (reject, quarantine, or none). A _dmarc record with p=none and a rua= address gives you reports. p=quarantine or p=reject asks receivers to stop forged mail.",
  },
  {
    code: "Missing CAA",
    title: "Any CA can issue a certificate for your domain",
    body: "CAA records restrict which certificate authorities can issue SSL/TLS certificates for your domain. Without CAA, any public CA may issue one. Adding 'CAA 0 issue \"letsencrypt.org\"' (or your CA of choice) tells every other CA to refuse, which narrows that gap.",
  },
  {
    code: "Single nameserver",
    title: "No DNS redundancy",
    body: "Best practice is at least two nameservers, ideally on different networks. A single NS is a single point of failure: when it goes down, your entire domain becomes unreachable.",
  },
];

const glossary = [
  {
    term: "A vs AAAA",
    body: "A records map a hostname to an IPv4 address (4 bytes, e.g. 192.0.2.10). AAAA records map to IPv6 (16 bytes). Modern domains should publish both: IPv6 traffic is now significant on every major network.",
  },
  {
    term: "CNAME",
    body: "An alias that points one hostname at another hostname (not an IP). The resolver follows the chain until it finds an A or AAAA. CNAMEs cannot coexist with most other record types at the same name and cannot live at the apex (use ALIAS or ANAME at the apex).",
  },
  {
    term: "MX",
    body: "Mail exchanger records, where email for the domain should be delivered. Each record has a priority (lower = preferred) and a target hostname. The target must itself resolve to an A/AAAA, never to a CNAME.",
  },
  {
    term: "TXT, SPF, DKIM, DMARC",
    body: "TXT records hold arbitrary text. Email authentication uses three of them: SPF (v=spf1 ...) lists allowed sending servers, DKIM publishes a public key for signing outgoing mail, and DMARC (_dmarc subdomain) tells receivers what to do when both SPF and DKIM fail.",
  },
  {
    term: "NS and SOA",
    body: "NS records list the authoritative nameservers for the zone. SOA (Start of Authority) holds zone metadata: primary nameserver, admin email, serial number, and refresh/retry timers used by secondary nameservers.",
  },
  {
    term: "CAA",
    body: "Certificate Authority Authorization. Restricts which CAs are allowed to issue certificates for the domain. Without a CAA record, any public CA can issue. With one, every other CA has to refuse. It is a rule that CAs follow, so it stops honest mistakes and not a CA that was broken into.",
  },
  {
    term: "TTL (Time To Live)",
    body: "How long resolvers may cache a record before re-querying. Low TTL (60s) makes changes propagate fast but increases DNS load. High TTL (24h) reduces load but means changes take longer to take effect. Lower TTLs before planned migrations.",
  },
];

// One linkable section per record type (/tools/dns-checker#a, #cname, #txt,
// #caa). These carry the content of the per-record blog posts that were folded
// into this page in August 2026, whose old URLs now redirect to these anchors.
// The tool reads the same anchor and opens that part of the result first.
const recordGuides = [
  {
    id: "a",
    heading: "A Record Lookup",
    intro:
      "An A record maps a hostname to an IPv4 address. It is the record a browser needs before it can connect, so with no A record (and no AAAA record for IPv6) there is no website. A domain may publish several A records. Resolvers return all of them and rotate the order, which spreads visitors across servers but does not notice when one of them is down.",
    example: "example.com.    300    IN    A    192.0.2.10",
    command: "dig example.com A +short",
    where:
      "In the result above, A and AAAA records are listed under Address Records, each with its TTL.",
    points: [
      "The TTL is how long resolvers cache the address: 60 to 300 seconds is common before a planned move, 3600 for stable records.",
      "Lower the TTL a day before you change hosting, so the old address has expired everywhere by the time you switch.",
      "After a hosting move, an A record that still points at the old server shows the wrong site, or nothing at all.",
    ],
    faq: [
      {
        question: "How do I find the IP address of a domain?",
        answer:
          "Look up its A record. Enter the domain in the tool above and read the Address Records section, or run 'dig example.com A +short' in a terminal. The answer is the IPv4 address the domain points to. The AAAA record holds the IPv6 address.",
      },
      {
        question: "Can a domain have more than one A record?",
        answer:
          "Yes. Several A records for the same name are valid and common. Resolvers return all of them in rotating order and the client usually connects to the first, which gives simple load spreading. DNS does not check whether a server is up, so real failover needs a load balancer or a DNS provider with health checks.",
      },
    ],
  },
  {
    id: "cname",
    heading: "CNAME Lookup",
    intro:
      "A CNAME record is an alias: it points one hostname at another hostname instead of at an IP address. The resolver follows the alias and then looks up the address of the target. CNAMEs are how a subdomain is connected to a hosted service, for example blog.example.com to a site builder or cdn.example.com to a CDN.",
    example: "blog.example.com.    3600    IN    CNAME    mysite.netlify.app.",
    command: "dig www.example.com CNAME +short",
    where:
      "In the result above, a CNAME appears under Address Records. Look up the exact subdomain, since a CNAME belongs to one name only.",
    points: [
      "A name with a CNAME cannot hold any other record, which is why the root of a domain (which needs MX and NS records) cannot be a plain CNAME. Use an A record there, or your DNS provider's ALIAS or CNAME flattening.",
      "The target must resolve. If the service changes or removes its hostname, your subdomain breaks with it.",
      "Keep chains short. Every extra alias is another lookup and another place to fail.",
    ],
    faq: [
      {
        question: "What is the difference between a CNAME and an A record?",
        answer:
          "An A record points a name at an IP address. A CNAME points a name at another name. Use a CNAME for a subdomain that should follow a third-party service when its addresses change. Use an A record when you control the address, or at the root of the domain where other records must live beside it.",
      },
      {
        question: "Why is my CNAME not working?",
        answer:
          "Check four things. The CNAME exists on the exact subdomain you are testing. Its target resolves to an address. There is no A record on the same name competing with it. And the change has had time to spread, which takes as long as the old record's TTL. For a custom domain on a hosting platform, the domain must also be added in that platform's dashboard.",
      },
    ],
  },
  {
    id: "txt",
    heading: "TXT Record Lookup",
    intro:
      "A TXT record stores a line of text in DNS. Today that text is mostly read by machines: SPF lists who may send email for the domain, DKIM publishes signing keys, DMARC sets the policy for failed mail, and services such as Google, Microsoft 365 and Stripe ask for a TXT record to prove you own the domain. One domain can hold many TXT records at once.",
    example: 'example.com.    IN    TXT    "v=spf1 include:_spf.google.com -all"',
    command: "dig example.com TXT +short",
    where:
      "In the result above, every TXT record is listed in the TXT Records section, and SPF and DMARC are also read out under Mail & Email Security.",
    points: [
      "SPF must start with exactly v=spf1, and a domain may have only one SPF record. Two is an error.",
      "DMARC lives at _dmarc.yourdomain and DKIM at selector._domainkey.yourdomain, not on the domain itself.",
      "Verification records such as google-site-verification= are safe to leave in place. Remove the ones for services you no longer use, since a very long TXT answer can be cut off.",
    ],
    faq: [
      {
        question: "How do I check the TXT records of a domain?",
        answer:
          "Enter the domain in the tool above and open the TXT Records section of the result, or run 'dig example.com TXT +short' in a terminal. For DMARC, look up _dmarc.example.com instead. This tool checks that name for you.",
      },
      {
        question: "Why can a service not see the TXT record I added?",
        answer:
          "Usually it is too early: allow 5 to 15 minutes, longer if the old answer had a long TTL. Otherwise the record is on the wrong name (the root when the service wanted a subdomain, or the other way round), or your DNS provider wrapped the value in an extra pair of quotes. Look the domain up here to see the record exactly as the world sees it.",
      },
    ],
  },
  {
    id: "caa",
    heading: "CAA Record Check",
    intro:
      "A CAA record names the certificate authorities that may issue SSL certificates for your domain. Every public CA must check it before issuing and must refuse if it is not listed. Without a CAA record, any CA may issue a certificate for the domain.",
    example: 'example.com.    IN    CAA    0 issue "letsencrypt.org"',
    command: "dig example.com CAA +short",
    where:
      "In the result above, CAA records have their own section with the tag and value of each, and a missing CAA record is noted in the grade details.",
    points: [
      "issue allows a CA to issue normal certificates, issuewild covers wildcard certificates, and iodef gives an address for reports about refused requests.",
      "Common identifiers: letsencrypt.org, digicert.com, sectigo.com, pki.goog (Google Trust Services) and amazon.com (AWS Certificate Manager).",
      "If a certificate renewal fails with a CAA error, the CA you use is missing from the record. Add it, or switch to a CA that is listed.",
    ],
    faq: [
      {
        question: "Do I need a CAA record?",
        answer:
          "It is optional, and your certificates work without one. Adding it is a small change that stops certificate authorities you never chose from issuing for your domain, and security audits often ask for it. List every CA you use before you add it, or the next renewal will be refused.",
      },
      {
        question: "How do I check which CAs can issue certificates for my domain?",
        answer:
          "Look up the domain's CAA records with the tool above or with 'dig example.com CAA +short'. Each issue or issuewild line names one allowed certificate authority. If there are no CAA records at all, every public CA is allowed.",
      },
    ],
  },
];

const faq = [
  {
    question: "What does this DNS lookup tool do?",
    answer:
      "This tool queries DNS servers to retrieve the eight main DNS record types for a domain. It shows A (IPv4), AAAA (IPv6), CNAME, MX (mail), NS (nameservers), TXT, SOA (start of authority), and CAA records. It also analyzes your email security configuration (SPF and DMARC) and gives your DNS setup a health grade.",
  },
  {
    question: "Is this DNS checker free?",
    answer:
      "Yes, completely free with no signup required. Enter any domain and get instant results. There are no daily limits.",
  },
  {
    question: "What are the different DNS record types?",
    answer:
      "A records map a domain to an IPv4 address. AAAA records map to IPv6. CNAME creates an alias pointing to another domain. MX records specify mail servers and their priority. NS records define the authoritative nameservers for the domain. TXT records hold text data often used for email authentication (SPF, DKIM, DMARC). SOA contains zone authority information like the primary nameserver and admin contact. CAA restricts which certificate authorities can issue SSL certificates for the domain.",
  },
  {
    question: "What is the DNS health grade based on?",
    answer:
      "The grade evaluates your DNS configuration across several criteria: whether you have A/AAAA records for availability, multiple nameservers for redundancy, MX records for email delivery, SPF and DMARC records for email security, CAA records for certificate security, and a proper SOA record. An A+ grade means at least 90 percent of the points, so one smaller thing, such as CAA or DMARC, can still be missing. For a subdomain such as www, nameservers, SOA and mail records do not count, since those belong to the domain.",
  },
  {
    question: "What are SPF and DMARC?",
    answer:
      "SPF (Sender Policy Framework) is a TXT record that specifies which mail servers are authorized to send email for your domain, helping prevent spoofing. DMARC (Domain-based Message Authentication, Reporting & Conformance) builds on SPF and DKIM to tell receiving servers what to do with unauthenticated emails. Both are essential for protecting your domain from email impersonation and improving deliverability.",
  },
  {
    question: "What are CAA records and why do they matter?",
    answer:
      "CAA (Certificate Authority Authorization) records specify which certificate authorities (CAs) are allowed to issue SSL/TLS certificates for your domain. Without CAA records, any CA can issue a certificate, increasing the risk of unauthorized certificate issuance. Adding CAA records is a simple but effective security measure.",
  },
  {
    question: "Why might my DNS records look different from what I expect?",
    answer:
      "DNS records can vary depending on which DNS resolver you query, due to caching and propagation delays. After making DNS changes, it can take anywhere from minutes to 48 hours for changes to propagate globally, depending on the record's TTL (Time To Live). This tool queries from the server's perspective, which may differ from your local resolver.",
  },
  {
    question: "Can I monitor my DNS continuously?",
    answer:
      "Yes, on the paid plans, from Indie at $4 a month. exit1.dev checks the record types you choose every 5 minutes on Indie and Nano and every minute on Pro, and alerts you when a record changes. The free plan covers uptime and SSL. A new account starts with 7 days of Nano, so you can try it without a card.",
  },
];

export default function DnsCheckerPage() {
  return (
    <>
      <StructuredData
        type="WebPage"
        data={{
          name: "Free DNS Lookup Tool",
          description:
            "Free DNS lookup tool to check the main DNS records for any domain (A, AAAA, MX, NS, TXT, SOA, CAA, CNAME), with email security analysis and DNS health grading.",
          url: "https://exit1.dev/tools/dns-checker",
          dateModified: LAST_UPDATED_ISO,
          publisher: {
            "@type": "Organization",
            name: "exit1.dev",
            url: "https://exit1.dev",
          },
        }}
      />
      <StructuredData
        type="SoftwareApplication"
        data={{
          name: "Free DNS Lookup Tool",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Web",
          url: "https://exit1.dev/tools/dns-checker",
          description:
            "Free online DNS lookup tool. Resolves A, AAAA, CNAME, MX, NS, TXT, SOA, CAA records, plus SPF and DMARC checks, with an overall DNS health grade.",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          publisher: {
            "@type": "Organization",
            name: "exit1.dev",
            url: "https://exit1.dev",
          },
        }}
      />
      <StructuredData
        type="HowTo"
        data={{
          name: "How to look up DNS records for any domain",
          description:
            "Use the exit1.dev DNS checker to retrieve the main record types and analyze email security in seconds.",
          step: howToSteps.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.name,
            text: s.text,
          })),
        }}
      />
      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: [...faq, ...recordGuides.flatMap((g) => g.faq)].map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }}
      />

      <PageShell>
        <PageContainer>
          <ToolPageHero
            toolName="DNS Checker"
            href="/tools/dns-checker"
            title="DNS Lookup Tool"
            description="Look up the main DNS records for any domain: A, AAAA, MX, NS, TXT, SOA, CAA, and CNAME. Analyze email security and get a DNS health grade. Free, no signup required."
          />

          {/* Tool Section: directly under the title, so the form shows without scrolling */}
          <PageSection>
            <SectionContent size="md" className="pt-8 pb-12 sm:pt-10 sm:pb-16">
              <Suspense>
                <DnsCheckerTool />
              </Suspense>
            </SectionContent>
          </PageSection>

          {/* Tools Navigation */}
          <PageSection>
            <SectionContent size="md" className="py-6">
              <ToolsNav current="/tools/dns-checker" />
            </SectionContent>
          </PageSection>

          {/* Example Result: static, crawlable by Google */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                What You Get
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Here&apos;s an example of the DNS records this tool reveals, with sample data. Try it above with any domain.
              </p>
              <div
                className="bg-foreground/[0.02] border border-foreground/10 rounded-xl p-6 sm:p-8"
                aria-label="Example DNS lookup result"
              >
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-foreground/10">
                  <div className="w-8 h-8 rounded-lg bg-success/10 border border-success/20 flex items-center justify-center text-xs font-bold text-success">
                    A
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-success">
                      DNS Health: A
                    </p>
                    <p className="text-xs text-muted-foreground">
                      yourdomain.com · 14 records found in 42ms
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">
                      A Record
                    </span>
                    <span className="text-sm font-medium font-mono">
                      192.0.2.10
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">
                      AAAA Record
                    </span>
                    <span className="text-sm font-medium font-mono">
                      2001:db8::10
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">
                      Nameservers
                    </span>
                    <span className="text-sm font-medium">
                      ns1.yourprovider.com
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">
                      MX Records
                    </span>
                    <span className="text-sm font-medium">
                      10 mail.yourdomain.com
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">SPF</span>
                    <span className="text-sm font-medium text-success">
                      Found
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">
                      DMARC
                    </span>
                    <span className="text-sm font-medium text-success">
                      Found
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-8 space-y-4 text-sm text-muted-foreground leading-relaxed max-w-3xl mx-auto">
                <p>
                  The lookup asks a DNS resolver for the eight most used record types of your domain. Right after a change, it can still show the old answer until the TTL runs out. You&apos;ll see{" "}
                  <strong className="text-foreground">A and AAAA records</strong>{" "}
                  (your domain&apos;s IP addresses with TTL values),{" "}
                  <strong className="text-foreground">
                    nameservers and SOA data
                  </strong>{" "}
                  (who manages your DNS zone), and{" "}
                  <strong className="text-foreground">MX records</strong> (where your
                  email is routed).
                </p>
                <p>
                  The tool also performs an{" "}
                  <strong className="text-foreground">
                    email security analysis
                  </strong>
                  : it looks for SPF and DMARC records, and whether they are strict enough to help against forged email. Combined with{" "}
                  <strong className="text-foreground">CAA record checks</strong>{" "}
                  (which restrict certificate issuance), this gives you a good picture of your domain&apos;s DNS health.
                </p>
                <p>
                  Only interested in the delegation? The{" "}
                  <Link
                    href="/tools/nameserver-lookup"
                    className="text-primary underline underline-offset-2"
                  >
                    nameserver lookup tool
                  </Link>{" "}
                  goes deeper on NS records specifically: it resolves each
                  nameserver to its own IP addresses, identifies which provider
                  runs your DNS, and grades redundancy across networks.
                </p>
                <p>
                  Only checking email? The{" "}
                  <Link
                    href="/tools/mx-lookup"
                    className="text-primary underline underline-offset-2"
                  >
                    MX record lookup
                  </Link>{" "}
                  lists the mail servers with their priority, names the email
                  provider behind them, and shows whether SPF and DMARC are set.
                </p>
              </div>
            </SectionContent>
          </PageSection>

          {/* How It Works */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
                How It Works
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">1</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Enter Domain</h3>
                  <p className="text-sm text-muted-foreground">
                    Type any domain name or URL. We&apos;ll extract the hostname
                    and look up its DNS records.
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">2</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    We Query DNS Servers
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Our server asks for eight record types in parallel: A, AAAA,
                    MX, NS, TXT, SOA, CAA, and CNAME, plus DMARC.
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">3</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    Get Your DNS Report
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    View the records, an email security analysis, and an overall
                    health grade. Copy, download, or share results instantly.
                  </p>
                </div>
              </div>
            </SectionContent>
          </PageSection>

          {/* Record type guides: one anchor per record type */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Look Up a Specific DNS Record Type
              </h2>
              <p className="text-center text-muted-foreground mb-8 max-w-xl mx-auto">
                One lookup returns eight record types. These guides explain the
                four that people most often come to check on their own.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mb-12">
                {recordGuides.map((g) => (
                  <a
                    key={g.id}
                    href={`#${g.id}`}
                    className="text-xs font-mono px-3 py-1.5 rounded-full border border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-colors"
                  >
                    {g.heading}
                  </a>
                ))}
                <Link
                  href="/tools/mx-lookup"
                  className="text-xs font-mono px-3 py-1.5 rounded-full border border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-colors"
                >
                  MX Record Lookup
                </Link>
                <Link
                  href="/tools/nameserver-lookup"
                  className="text-xs font-mono px-3 py-1.5 rounded-full border border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-colors"
                >
                  Nameserver Lookup
                </Link>
              </div>
              <div className="space-y-6 max-w-3xl mx-auto">
                {recordGuides.map((g) => (
                  <section
                    key={g.id}
                    id={g.id}
                    className="scroll-mt-24 p-6 sm:p-8 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <h3 className="text-xl font-semibold mb-3">{g.heading}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                      {g.intro}
                    </p>
                    <pre className="text-xs sm:text-sm font-mono text-foreground/80 bg-background/40 border border-foreground/5 rounded-lg p-3 mb-2 overflow-x-auto">
                      <code>{g.example}</code>
                    </pre>
                    <p className="text-xs text-muted-foreground mb-4">
                      Command line: <code className="font-mono">{g.command}</code>
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                      {g.where}
                    </p>
                    <ul className="space-y-2 mb-6">
                      {g.points.map((point) => (
                        <li
                          key={point}
                          className="text-sm text-muted-foreground leading-relaxed flex items-start gap-2"
                        >
                          <span className="w-1 h-1 mt-2 rounded-full bg-primary/60 flex-shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="space-y-4 pt-4 border-t border-foreground/10">
                      {g.faq.map((item) => (
                        <div key={item.question}>
                          <h4 className="text-sm font-semibold mb-1">
                            {item.question}
                          </h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {item.answer}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          {/* DNS Glossary */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                DNS Record Glossary
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Plain-language definitions of every record type you will see in a DNS lookup.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
                {glossary.map((item) => (
                  <div
                    key={item.term}
                    id={`glossary-${item.term.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}
                    className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <h3 className="font-semibold mb-1.5">{item.term}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          {/* Common DNS Issues */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Common DNS Issues
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                The misconfigurations and resolver errors that hurt DNS health, and how to spot them.
              </p>
              <div className="space-y-4 max-w-3xl mx-auto">
                {dnsIssues.map((err) => (
                  <div
                    key={err.code}
                    id={`issue-${err.code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}
                    className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <code className="inline-block text-xs font-mono px-2 py-1 rounded-md bg-warning/10 border border-warning/20 text-warning mb-3">
                      {err.code}
                    </code>
                    <h3 className="font-semibold mb-2">{err.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{err.body}</p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          <RelatedTools current="/tools/dns-checker" />

          {/* FAQ Section */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
                Frequently Asked Questions
              </h2>
              <div className="max-w-3xl mx-auto">
                <Accordion type="single" collapsible className="w-full">
                  {faq.map((item, i) => (
                    <AccordionItem
                      key={i}
                      value={`faq-${i}`}
                      className="border-primary/10"
                    >
                      <AccordionTrigger className="text-left text-base hover:text-primary hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </SectionContent>
          </PageSection>

          {/* Related Articles */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Learn More About DNS
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Guides on DNS record types, email authentication, propagation,
                and domain security.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <Link
                  href="/blog/dns-record-types-explained"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    DNS Record Types Explained
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    A, AAAA, MX, CNAME, TXT, NS, SOA, CAA: what every record
                    type does and when you need it.
                  </p>
                </Link>
                <Link
                  href="/blog/spf-dkim-dmarc-email-authentication-guide"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    SPF, DKIM, and DMARC Guide
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Protect your domain from email spoofing with three DNS
                    records. Step-by-step setup guide.
                  </p>
                </Link>
                <Link
                  href="/blog/how-to-check-dns-records"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    How to Check DNS Records
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Three free methods to look up DNS records for any domain:
                    web tools, command line, and more.
                  </p>
                </Link>
                <Link
                  href="/blog/dns-propagation-how-long-do-changes-take"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    DNS Propagation Explained
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Why DNS changes take time, how TTL and caching work, and how
                    to speed up propagation.
                  </p>
                </Link>
              </div>
            </SectionContent>
          </PageSection>

          {/* Trust & freshness */}
          <PageSection>
            <SectionContent size="md" className="py-6">
              <p className="text-center text-xs text-muted-foreground">
                Last updated{" "}
                <time dateTime={LAST_UPDATED_ISO}>{LAST_UPDATED_DISPLAY}</time>{" "}
                · Built and maintained by{" "}
                <Link href="/" className="underline underline-offset-2 hover:text-foreground transition-colors">
                  exit1.dev
                </Link>
                : uptime, SSL, and domain monitoring with instant alerts.
              </p>
            </SectionContent>
          </PageSection>

          {/* CTA to full monitoring */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <div className="text-center bg-primary/5 border border-primary/10 rounded-2xl p-8 sm:p-12">
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">
                  Need Continuous DNS Monitoring?
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto mb-8">
                  exit1.dev can check your DNS records every 5 minutes and alert you when one changes. DNS checks are on the paid plans, from Indie at $4 a month. A new account starts with 7 days of Nano, so you can try them without a card. The free plan covers uptime and SSL.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 text-base font-semibold"
                >
                  <a
                    href={buildSignupUrl({ campaign: "tool_dns", medium: "tool_footer" })}
                  >
                    Start Monitoring
                  </a>
                </Button>
              </div>
            </SectionContent>
          </PageSection>
        </PageContainer>
      </PageShell>
    </>
  );
}
