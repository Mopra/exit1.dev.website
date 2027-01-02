"use client";

import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import { MoveBlock } from '@/components/MoveBlock';
import { PricingCards, type TierKey } from '@/components/PricingCards';
import { PARENT_ORG_ID, PRODUCT_REPO } from '@/lib/siteSchema';

type Value = string | boolean;
type FeatureRow = { label: string; values: Record<TierKey, Value>; comingSoon?: boolean };
type FeatureGroup = { title: string; rows: FeatureRow[] };

const featureGroups: FeatureGroup[] = [
  {
    title: "Monitoring",
    rows: [
      { label: "Monitors", values: { free: "50", indie: "100", nano: "250", pro: "1,000" } },
      { label: "Minimum check interval", values: { free: "5 min", indie: "1 min", nano: "30 sec", pro: "15 sec" } },
      { label: "Live probe stream", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "Region choice (US or EU)", values: { free: false, indie: false, nano: true, pro: true } },
      { label: "HTTP/HTTPS, TCP, UDP, WebSocket, ICMP", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "SSL certificate monitoring", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "DNS record monitoring", values: { free: false, indie: true, nano: true, pro: true } },
      { label: "Response validation (JSON, text)", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "Bulk import + bulk edit", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "Maintenance mode", values: { free: false, indie: false, nano: true, pro: true } },
    ],
  },
  {
    title: "Alerting",
    rows: [
      { label: "Email alerts", values: { free: "50/hr, 300/mo", indie: "100/hr, 800/mo", nano: "250/hr, 2,500/mo", pro: "1,000/hr, 10,000/mo" } },
      { label: "SMS alerts", values: { free: false, indie: false, nano: false, pro: "25/hr, 50/mo" } },
      { label: "Webhooks in total", values: { free: "1", indie: "3", nano: "10", pro: "100" } },
      { label: "Slack / Discord / Microsoft Teams / Pumble / Telegram / Pushover / PagerDuty / Opsgenie", values: { free: "Yes, uses the 1 webhook", indie: "Yes, each uses a webhook", nano: "Yes, each uses a webhook", pro: "Yes, each uses a webhook" } },
      { label: "Flap detection + smart verification", values: { free: true, indie: true, nano: true, pro: true } },
    ],
  },
  {
    title: "Status pages",
    rows: [
      { label: "Public status pages", values: { free: "1", indie: "1", nano: "5", pro: "50" } },
      { label: "Drag-and-drop builder", values: { free: false, indie: true, nano: true, pro: true } },
      { label: "Custom branding (logo, colors, favicon)", values: { free: false, indie: true, nano: true, pro: true } },
      { label: "Remove exit1.dev badge branding", values: { free: false, indie: true, nano: true, pro: true } },
      { label: "Custom domain", values: { free: false, indie: false, nano: false, pro: true } },
    ],
  },
  {
    title: "Domains & intelligence",
    rows: [
      { label: "Domain Intelligence (domain expiry, WHOIS)", values: { free: false, indie: false, nano: true, pro: true } },
      { label: "Domain expiry alerts", values: { free: false, indie: false, nano: true, pro: true } },
    ],
  },
  {
    title: "API & integrations",
    rows: [
      { label: "REST API access", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "API keys", values: { free: "1", indie: "3", nano: "10", pro: "100" } },
      { label: "MCP (Claude, Cursor, Windsurf)", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "CSV bulk export", values: { free: false, indie: false, nano: false, pro: true } },
    ],
  },
  {
    title: "Data & reporting",
    rows: [
      { label: "Log retention", values: { free: "60 days", indie: "90 days", nano: "365 days (1 yr)", pro: "1,095 days (3 yr)" } },
      { label: "Analytics dashboards", values: { free: true, indie: true, nano: true, pro: true } },
      { label: "Client reports and SLA reports, emailed monthly", values: { free: false, indie: false, nano: false, pro: true } },
    ],
  },
  {
    title: "Team",
    rows: [
      { label: "Team seats", values: { free: "None", indie: "None", nano: "None", pro: "10" } },
    ],
  },
];

const billingFaq: { q: string; a: ReactNode }[] = [
  {
    q: "How do I upgrade?",
    a: "Pick a plan above and pay by card. Your new limits switch on right away.",
  },
  {
    q: "How do I change my card or get invoices?",
    a: (
      <>
        In the app, open <strong className="text-foreground/90">Plans &amp; billing</strong> in the
        sidebar. Your card and every invoice live there.
      </>
    ),
  },
  {
    q: "How do I cancel?",
    a: "Any time, from Plans & billing. You keep your plan until the period ends, then move to Free. Your monitors are kept: those over the Free limit are paused. Free keeps 60 days of history, so older history is deleted. Export what you need first.",
  },
  {
    q: "Refunds or other questions?",
    a: (
      <>
        Email{" "}
        <a
          href="mailto:connect@exit1.dev"
          className="text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors"
        >
          connect@exit1.dev
        </a>
        {" "}within 14 days of a charge and we will look at your refund request. Other questions are welcome any time.
      </>
    ),
  },
];

// Slugs from src/content/competitors.ts. Listed by hand because this is a
// client component and importing the full comparison data would ship it all
// to the browser.
const compareLinks: { slug: string; name: string }[] = [
  { slug: 'uptimerobot', name: 'UptimeRobot' },
  { slug: 'better-stack', name: 'Better Stack' },
  { slug: 'pingdom', name: 'Pingdom' },
  { slug: 'statuscake', name: 'StatusCake' },
  { slug: 'hyperping', name: 'Hyperping' },
  { slug: 'checkly', name: 'Checkly' },
  { slug: 'site24x7', name: 'Site24x7' },
  { slug: 'uptime-kuma', name: 'Uptime Kuma' },
];

const tierOrder: TierKey[] = ['free', 'indie', 'nano', 'pro'];
const tierLabels: Record<TierKey, string> = { free: 'Free', indie: 'Indie', nano: 'Nano', pro: 'Pro' };

const PricingPage = () => {
  return (
    <PageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // `offers` is not a property of WebPage: the previous shape was
          // silently dropped by every parser. SoftwareApplication is the right
          // entity for a monitoring SaaS and is what Google reads offers from.
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": "exit1.dev",
            "url": "https://exit1.dev",
            "applicationCategory": "DeveloperApplication",
            "applicationSubCategory": "Website & API Uptime Monitoring",
            "operatingSystem": "Web",
            "description": "Uptime, SSL, domain and API monitoring with instant alerts, public status pages, a REST API and MCP access.",
            "publisher": { "@id": PARENT_ORG_ID },
            "sameAs": [PRODUCT_REPO],
            "offers": [
              { "@type": "Offer", "name": "Free", "price": "0", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "50 monitors, 5-minute checks, API + MCP" },
              { "@type": "Offer", "name": "Indie (Annual)", "price": "3", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "100 monitors, 1-minute checks, branded status page, API + MCP, billed annually ($36/yr)" },
              { "@type": "Offer", "name": "Indie (Monthly)", "price": "4", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "100 monitors, 1-minute checks, branded status page, API + MCP, billed monthly" },
              { "@type": "Offer", "name": "Nano (Annual)", "price": "7", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "250 monitors, 30-second checks, domain intelligence, region choice, billed annually ($84/yr)" },
              { "@type": "Offer", "name": "Nano (Monthly)", "price": "9", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "250 monitors, 30-second checks, domain intelligence, region choice, billed monthly" },
              { "@type": "Offer", "name": "Pro (Annual)", "price": "20", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "1,000 monitors, 15-second checks, 3-year retention, SMS, API + MCP, billed annually ($240/yr)" },
              { "@type": "Offer", "name": "Pro (Monthly)", "price": "24", "priceCurrency": "USD", "url": "https://exit1.dev/pricing", "description": "1,000 monitors, 15-second checks, 3-year retention, SMS, API + MCP, billed monthly" },
            ],
          }),
        }}
      />

      <PageContainer>
        <PageHero size="lg">
          <div className="mb-6 sm:mb-8">
            <Link
              href="/"
              className="inline-flex items-center text-foreground/70 hover:text-foreground transition-colors duration-200 mb-4 sm:mb-6 text-sm sm:text-base cursor-pointer interactive"
            >
              <ArrowLeft className="mr-2 w-3 h-3 sm:w-4 sm:h-4" />
              Back to Home
            </Link>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
            Simple pricing.
            <br />
            No surprises.
          </h1>

          <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed max-w-2xl">
            Every new account gets Nano free for 7 days, no credit card. Then keep going on Free with 50 monitors and API access, or pick the plan that fits.
          </p>
        </PageHero>

        <PageSection className="py-16">
          <SectionContent size="lg">
            <PricingCards />

            <MoveBlock medium="pricing_move" campaign="pricing" className="mt-12" />

            {/* Feature comparison table */}
            <div className="mt-20">
              <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold mb-3">Compare every feature</h2>
                <p className="text-foreground/60">
                  Every limit and capability across all four plans.
                </p>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background/60 backdrop-blur-sm">
                    <tr className="border-b border-foreground/10">
                      <th className="text-left font-semibold px-4 py-4 min-w-[240px]">Feature</th>
                      {tierOrder.map((t) => (
                        <th key={t} className="text-left font-semibold px-4 py-4 min-w-[120px]">
                          {tierLabels[t]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {featureGroups.map((group) => (
                      <Fragment key={group.title}>
                        <tr className="bg-foreground/[0.03]">
                          <td
                            colSpan={5}
                            className="px-4 py-3 text-xs uppercase tracking-wider font-semibold text-foreground/50"
                          >
                            {group.title}
                          </td>
                        </tr>
                        {group.rows.map((row) => (
                          <tr key={`${group.title}-${row.label}`} className="border-b border-foreground/5">
                            <td className="px-4 py-3 text-foreground/80 align-top">
                              {row.label}
                              {row.comingSoon && (
                                <span className="ml-2 text-[10px] uppercase tracking-wider text-primary/80 bg-primary/10 border border-primary/20 rounded px-1.5 py-0.5 align-middle">
                                  Coming soon
                                </span>
                              )}
                            </td>
                            {tierOrder.map((t) => (
                              <td key={t} className="px-4 py-3 align-top">
                                <ValueCell value={row.values[t]} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FAQ/Additional info */}
            <div className="mt-20 text-center">
              <h2 className="text-2xl font-bold mb-4">Questions?</h2>
              <p className="text-foreground/70 mb-6 max-w-xl mx-auto">
                The Free plan is genuinely free: no credit card, no time limit, no
                expiry. Every new account starts with 7 days of Nano, no credit card
                needed, and drops to Free afterwards unless you subscribe. Indie
                and Pro also open with 7 days free, and you can cancel before it
                ends without being charged. Save 17 to 25% with annual billing, and
                change plans anytime.
              </p>
              <dl className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto mb-8 text-left">
                {billingFaq.map((item) => (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-5"
                  >
                    <dt className="font-semibold mb-1.5">{item.q}</dt>
                    <dd className="text-sm text-foreground/70 leading-relaxed">{item.a}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-col sm:flex-row gap-4 justify-center flex-wrap">
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full px-6 py-3 border-foreground/20 hover:bg-foreground/5"
                >
                  <Link href="/compare">
                    Compare to alternatives
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full px-6 py-3 border-foreground/20 hover:bg-foreground/5"
                >
                  <a href="https://docs.exit1.dev/billing/faq" target="_blank" rel="noopener noreferrer">
                    Billing FAQ
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full px-6 py-3 border-foreground/20 hover:bg-foreground/5"
                >
                  <a href="https://docs.exit1.dev/billing/manage" target="_blank" rel="noopener noreferrer">
                    Managing your plan
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full px-6 py-3 border-foreground/20 hover:bg-foreground/5"
                >
                  <a href="https://discord.com/invite/uZvWbpwJZS" target="_blank" rel="noopener noreferrer">
                    Ask in Discord
                  </a>
                </Button>
              </div>
              <div className="mt-10">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground/50 mb-4">
                  Switching from another monitor?
                </h3>
                <div className="flex flex-wrap justify-center gap-2.5">
                  {compareLinks.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/compare/${c.slug}`}
                      className="rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 py-1.5 text-sm text-foreground/75 hover:bg-foreground/[0.06] hover:text-foreground transition-colors cursor-pointer interactive"
                    >
                      {c.name} alternative
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
};

function ValueCell({ value }: { value: Value }) {
  if (value === true) return <Check className="w-4 h-4 text-success" />;
  if (value === false) return <Minus className="w-4 h-4 text-foreground/20" />;
  return <span className="text-foreground/80">{value}</span>;
}

export default PricingPage;
