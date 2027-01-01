import { Suspense } from "react";
import { Metadata } from "next";
import Link from "next/link";
import StructuredData from "@/components/StructuredData";
import DomainCheckerTool from "./DomainCheckerTool";
import {
  PageShell,
  PageContainer,
  PageSection,
  SectionContent,
} from "@/components/PageLayout";
import { ToolPageHero } from "@/components/ToolPageHero";
import { buildBillingUrl, buildSignupUrl } from "@/lib/cta";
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
const TITLE = "Domain Expiry Checker: Check Any Domain's Expiry Date Free";
const DESCRIPTION =
  "Free domain expiry checker. See when a domain expires, the days left, whether it has already expired, plus its registrar and nameservers. No signup.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords:
    "free domain checker, domain expiration checker, domain expiry checker, check domain expiration, domain whois lookup, domain age checker, domain registration checker, whois lookup tool, domain name checker, domain expiry date",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "https://exit1.dev/tools/domain-expiration-checker",
  },
  twitter: {
    title: TITLE,
    description: DESCRIPTION,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/tools/domain-expiration-checker",
  },
};

const LAST_UPDATED_ISO = "2027-01-02";
const LAST_UPDATED_DISPLAY = "January 2, 2027";

const howToSteps = [
  {
    name: "Enter a domain",
    text: "Type any domain or full URL. The tool extracts the registrable name (apex) for you: example.com from https://www.example.com/path.",
  },
  {
    name: "Run the lookup",
    text: "Our server queries RDAP first (the modern protocol) and falls back to WHOIS for registries that have not migrated yet.",
  },
  {
    name: "Inspect the registration",
    text: "See expiry, days remaining, registrar, nameservers, creation date, and EPP status codes. Copy, share, or download the report.",
  },
];

const domainStatuses = [
  {
    code: "ok / active",
    title: "Domain is registered and unrestricted",
    body: "The default healthy state. The domain is registered, in good standing, and has no active locks. If other status codes are listed too, their restrictions apply.",
  },
  {
    code: "clientTransferProhibited",
    title: "Transfer lock: the recommended default",
    body: "Set by your registrar to prevent unauthorised transfers. You should always have this lock enabled on important domains: disable it only briefly when actually transferring. Without it, a leaked auth code is enough to steal the domain.",
  },
  {
    code: "clientDeleteProhibited",
    title: "Deletion lock",
    body: "Prevents accidental or malicious deletion at the registrar level. Recommended for any domain you actually care about.",
  },
  {
    code: "clientUpdateProhibited",
    title: "Update lock",
    body: "Prevents changes to nameservers or registrant data. Useful when you suspect compromise or want to freeze the configuration.",
  },
  {
    code: "pendingDelete",
    title: "Domain is about to be deleted",
    body: "End of the line. The domain has passed the redemption period and is queued for deletion (typically a 5-day window). After deletion it becomes available for anyone to register.",
  },
  {
    code: "redemptionPeriod",
    title: "Expired: last chance to renew",
    body: "The domain expired and is now in the 30-day redemption period. The original owner can still recover it, but the registrar will charge a redemption fee on top of the renewal cost (often $80 to $200).",
  },
  {
    code: "autoRenewPeriod",
    title: "In auto-renew grace window",
    body: "The domain reached its expiry date and the registry extended it by itself. That does not mean the owner has paid. If nobody pays, the registrar can still delete it in this window, up to 45 days for .com. Check in your registrar account that the renewal went through.",
  },
  {
    code: "serverHold",
    title: "Removed from the DNS by the registry",
    body: "The registry has put the domain on hold, usually due to non-payment, a UDRP/legal action, or abuse. The code clientHold does the same and is set by the registrar, often for an unpaid renewal. The domain still exists but does not resolve.",
  },
];

const glossary = [
  {
    term: "RDAP vs WHOIS",
    body: "RDAP is the modern replacement for WHOIS: structured JSON over HTTPS, with proper internationalisation. WHOIS is the legacy text-based protocol over port 43. RDAP is the future; WHOIS still has the longest tail of registry support.",
  },
  {
    term: "Registrar vs registry",
    body: "The registry runs the TLD (Verisign for .com, Public Interest Registry for .org). The registrar is the company you bought the domain from (Namecheap, Cloudflare, GoDaddy). Registrars sell, registries store the authoritative record.",
  },
  {
    term: "EPP status codes",
    body: "Standardised codes that describe the current state of a domain: clientTransferProhibited, pendingDelete, redemptionPeriod, etc. Codes prefixed with 'client' are set by your registrar; 'server' codes are set by the registry.",
  },
  {
    term: "Grace period",
    body: "After the expiry date, many registrars give a grace period of up to 45 days where you can renew at the normal price. The website and email can stop at any point after the expiry date, often within days.",
  },
  {
    term: "Redemption period",
    body: "After the grace period, the domain enters a ~30-day redemption phase. You can still recover it but pay a steep redemption fee. The domain stops resolving during redemption.",
  },
  {
    term: "Pending delete",
    body: "Final ~5-day window before the domain drops to the public pool. After this, anyone (including drop-catchers and squatters) can register it. If your domain is here, the time to restore it has normally passed.",
  },
  {
    term: "ccTLD vs gTLD",
    body: "ccTLDs are country-code TLDs (.de, .fr, .uk): each runs under that country's policies. gTLDs are generic TLDs (.com, .org, .dev) governed by ICANN. ccTLDs often have stricter privacy rules and may not expose all registration data publicly.",
  },
];

const faq = [
  {
    question: "What does this domain expiration checker do?",
    answer:
      "This tool queries RDAP and WHOIS databases to retrieve your domain's registration details. It shows you the expiry date, days until expiry, registrar, nameservers, creation date, and registry status codes, all in real time.",
  },
  {
    question: "Is this domain checker free?",
    answer:
      "Yes, completely free with no signup required. Just enter a domain and check instantly. There are no daily limits.",
  },
  {
    question: "What happens when a domain expires?",
    answer:
      "When a domain expires, it typically goes through several stages: a grace period (often up to 45 days) where the owner can still renew at the regular price, a redemption period (30 days) where renewal is possible but at a premium, and finally deletion, where the domain becomes available for anyone to register. At some point after the expiry date, often within days, the website and email stop working.",
  },
  {
    question: "How often should I check my domain expiration?",
    answer:
      "You should check at least monthly, especially if auto-renewal isn't enabled. For critical business domains, continuous monitoring is recommended. On the Nano and Pro plans, exit1.dev reads the date for you and alerts you 30, 14, 7 and 1 day before expiry.",
  },
  {
    question: "What is RDAP and how is it different from WHOIS?",
    answer:
      "RDAP (Registration Data Access Protocol) is the modern replacement for WHOIS. It returns structured JSON data, supports HTTPS, and has better internationalization. This tool uses RDAP as the primary lookup method and falls back to WHOIS for registries that don't yet support RDAP.",
  },
  {
    question: "What are EPP status codes?",
    answer:
      "EPP (Extensible Provisioning Protocol) status codes indicate the current state of a domain. Common codes include 'clientTransferProhibited' (transfer locked), 'clientDeleteProhibited' (deletion locked), and 'ok' (no restrictions). These codes help you understand what actions are currently allowed on the domain.",
  },
  {
    question: "Why can't I find information for my domain?",
    answer:
      "Some registries have rate limits or don't expose all data publicly. Country-code TLDs (like .de, .fr) may have stricter privacy policies. If a lookup fails, try again after a minute. Some registries, like .de and .nl, never publish the expiry date, so you only see the nameservers, the status and sometimes the registrar.",
  },
  {
    question: "How do I check a domain's expiry date?",
    answer:
      "Enter the domain above and run the check. The result shows the expiry date and the number of days remaining, read from the registry through RDAP, with WHOIS as the fallback. It works for domains you do not own, as long as the registry publishes the date. Some countries do not, for example .de, .nl, .be, .eu, .ch, .at, .no and .au. Then we show what is public, without an expiry date.",
  },
  {
    question: "How do I check if a domain is expired?",
    answer:
      "Look the domain up above. If the end date has passed, the result is marked Expired and shows how many days ago it ran out. Be careful with .com and .net when you look elsewhere: the registry moves the date a year ahead by itself on the expiry day, even when the owner has not paid. In those weeks we also read the date at the registrar. If we cannot read it, we say that the renewal is not confirmed. An expired domain usually still appears in the registry for a while: most registrars allow a grace period, then a redemption period, before the name is released for anyone to register.",
  },
  {
    question: "Can I monitor my domain expiration automatically?",
    answer:
      "Yes, on the Nano ($9/mo) and Pro plans. exit1.dev watches each domain's expiry date and alerts you at configurable thresholds before it lapses, so a renewal never slips by. The Free and Indie plans don't include domain expiry alerts. Nano starts with a 7-day free trial.",
  },
];

export default function DomainExpirationCheckerPage() {
  return (
    <>
      <StructuredData
        type="WebPage"
        data={{
          name: "Free Domain Expiration Checker Tool",
          description:
            "Free domain expiration checker tool to instantly verify any domain's expiry date, registrar, nameservers, and registration details.",
          url: "https://exit1.dev/tools/domain-expiration-checker",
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
          name: "Free Domain Expiration Checker",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: "https://exit1.dev/tools/domain-expiration-checker",
          description:
            "Free online domain expiration checker. Queries RDAP and WHOIS for any domain to retrieve expiry, registrar, nameservers, EPP status codes, and registration dates.",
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
          name: "How to check when a domain expires",
          description:
            "Use the exit1.dev domain expiration checker to look up any domain's expiry, registrar, and registration status in seconds.",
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
          mainEntity: faq.map((item) => ({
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
            toolName="Domain Checker"
            href="/tools/domain-expiration-checker"
            title="Domain Expiry Checker"
            description="Check when a domain expires. Enter a domain to see its expiration date, the days remaining, whether it has already expired, and its registrar and nameservers. Free, no signup required."
          />

          {/* Tool Section: directly under the title, so the form shows without scrolling */}
          <PageSection>
            <SectionContent size="md" className="pt-8 pb-12 sm:pt-10 sm:pb-16">
              <Suspense>
                <DomainCheckerTool />
              </Suspense>
            </SectionContent>
          </PageSection>

          {/* Tools Navigation */}
          <PageSection>
            <SectionContent size="md" className="py-6">
              <ToolsNav current="/tools/domain-expiration-checker" />
            </SectionContent>
          </PageSection>

          {/* Example Result: static, crawlable by Google */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                What You Get
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Here&apos;s an example of the domain registration details this tool reveals, with sample data. Try it above with your own domain.
              </p>
              <div className="bg-foreground/[0.02] border border-foreground/10 rounded-xl p-6 sm:p-8" aria-label="Example domain check result">
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-foreground/10">
                  <div className="w-8 h-8 rounded-lg bg-success/10 border border-success/20 flex items-center justify-center text-xs font-bold text-success">
                    OK
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-success">Domain Active</p>
                    <p className="text-xs text-muted-foreground">yourdomain.com · Expires in 243 days</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">Domain</span>
                    <span className="text-sm font-medium">yourdomain.com</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">Registrar</span>
                    <span className="text-sm font-medium">Your registrar</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">Created</span>
                    <span className="text-sm font-medium">March 3, 2015</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">Expires</span>
                    <span className="text-sm font-medium">in 243 days</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">Nameservers</span>
                    <span className="text-sm font-medium">ns1.yourprovider.com</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-foreground/5">
                    <span className="text-xs text-muted-foreground">Domain Age</span>
                    <span className="text-sm font-medium">Over 10 years</span>
                  </div>
                </div>
              </div>
              <div className="mt-8 space-y-4 text-sm text-muted-foreground leading-relaxed max-w-3xl mx-auto">
                <p>
                  The checker queries RDAP and WHOIS databases to retrieve your
                  domain&apos;s registration record. You&apos;ll see the{" "}
                  <strong className="text-foreground">expiry date</strong> (where the registry publishes it) with a countdown in days, the registrar that manages the domain,
                  authoritative nameservers, and the original creation date. This
                  tells you how much time you have before renewal is required.
                </p>
                <p>
                  <strong className="text-foreground">Registry status codes</strong> like
                  clientTransferProhibited or serverDeleteProhibited indicate
                  protections applied to the domain. If a domain shows
                  pendingDelete or redemptionPeriod, it has expired and is on its way to being deleted. Monitoring your domain&apos;s expiration helps you avoid accidental lapses that could take your website offline or let
                  someone else register it.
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
                    Type any domain name or URL. We&apos;ll extract the
                    registrable domain automatically.
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">2</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    We Query the Registry
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Our server queries RDAP and WHOIS databases to retrieve the
                    full domain registration record.
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">3</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    See the Results
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    View expiry date, registrar, nameservers, registration age,
                    and status codes instantly.
                  </p>
                </div>
              </div>
            </SectionContent>
          </PageSection>

          {/* Domain Glossary */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Domain Registration Glossary
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                The terms that appear on every domain lookup, explained without the registrar marketing fluff.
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

          {/* EPP Status Codes */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                EPP Status Codes &amp; Domain Lifecycle
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                The codes you will see in the lookup result: what they mean and which ones to actually worry about.
              </p>
              <div className="space-y-4 max-w-3xl mx-auto">
                {domainStatuses.map((s) => (
                  <div
                    key={s.code}
                    id={`status-${s.code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}
                    className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <code className="inline-block text-xs font-mono px-2 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary mb-3">
                      {s.code}
                    </code>
                    <h3 className="font-semibold mb-2">{s.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{s.body}</p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          <RelatedTools current="/tools/domain-expiration-checker" />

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
                Learn More About Domain Management
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Guides on domain expiration, WHOIS lookups, and protecting your domain portfolio.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <Link href="/blog/how-to-check-domain-expiration-date" className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors">
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">How to Check When a Domain Expires</h3>
                  <p className="text-sm text-muted-foreground">Three free methods to find any domain&apos;s expiration date, registrar, and nameservers.</p>
                </Link>
                <Link href="/blog/domain-expiration-silent-killer-websites" className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors">
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">Domain Expiration: The Silent Killer</h3>
                  <p className="text-sm text-muted-foreground">Why domain expiration is the most preventable disaster in web operations.</p>
                </Link>
                <Link href="/blog/whois-lookup-guide" className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors">
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">WHOIS Lookup Guide</h3>
                  <p className="text-sm text-muted-foreground">What domain registration data reveals about ownership, security, and expiration.</p>
                </Link>
                <Link href="/blog/never-lose-domain-again-complete-guide" className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors">
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">How to Never Lose a Domain Again</h3>
                  <p className="text-sm text-muted-foreground">The definitive guide to domain monitoring, alerts, and renewal automation.</p>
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
                  Domain expiration monitoring: get an email instead
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto mb-8">
                  Checking by hand only works if you remember to do it.
                  exit1.dev reads the expiry date of each domain for you and
                  emails you 30, 14, 7 and 1 day before it runs out, on the Nano
                  plan. You can add a domain that has no website too.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 text-base font-semibold"
                >
                  <a
                    href={buildBillingUrl({
                      plan: "nano",
                      period: "monthly",
                      campaign: "domain_expiry_alert",
                      medium: "tool_footer",
                    })}
                  >
                    Try Nano free for 7 days
                  </a>
                </Button>
                <p className="text-sm text-muted-foreground max-w-xl mx-auto mt-4">
                  Nano is a paid plan: $9 a month after the 7 free days. You add
                  a card at checkout, and you pay nothing if you cancel before
                  they are over. Only need uptime and SSL?{" "}
                  <a
                    href={buildSignupUrl({ campaign: "tool_domain_expiry", medium: "tool_footer" })}
                    className="underline underline-offset-2 hover:text-foreground transition-colors"
                  >
                    Create a free account
                  </a>
                  .
                </p>
              </div>
            </SectionContent>
          </PageSection>
        </PageContainer>
      </PageShell>
    </>
  );
}
