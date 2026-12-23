import React from 'react';
import { Metadata } from 'next';
import { SegmentPage } from '@/components/SegmentPage';
import { PageSection, SectionContent } from '@/components/PageLayout';
import {
  Layers,
  Shield,
  Globe,
  MessageSquare,
  Code,
  FileCheck,
  Bell,
  Bot,
} from 'lucide-react';

const title = "Uptime Monitoring for Multi-Tenant SaaS";
const description = "Monitor every customer hostname, subdomain and custom domain, not just your homepage. 1,000 monitors and 15-second checks on Pro for $24/month, confirmed from the US and EU before anyone is paged.";

export const metadata: Metadata = {
  title,
  description,
  keywords: "multi-tenant SaaS monitoring, customer subdomain monitoring, custom domain SSL monitoring, tenant uptime monitoring, per-customer monitoring, SaaS uptime monitor, white-label SaaS monitoring",
  openGraph: {
    title: `${title} | exit1.dev`,
    description,
    type: "website",
    url: "https://exit1.dev/saas",
  },
  twitter: {
    title: `${title} | exit1.dev`,
    description,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/saas",
  },
};

const hostnames = [
  { host: "app.yourproduct.com", status: "Up", tone: "text-success" },
  { host: "acme.yourproduct.com", status: "Up", tone: "text-success" },
  { host: "shop.globex.com", status: "SSL error", tone: "text-destructive" },
  { host: "portal.initech.io", status: "Up", tone: "text-success" },
  { host: "umbrella.yourproduct.com", status: "Down", tone: "text-destructive" },
];

export default function SaasPage() {
  return (
    <SegmentPage
      slug="saas"
      eyebrow="For B2B SaaS"
      title="Monitor every customer, not just your homepage"
      description="If each customer gets their own site, subdomain, shop or instance, your homepage monitor can stay green while one tenant is down or a custom domain certificate has expired. exit1 lets you watch each customer hostname on its own."
      ctaText="Start monitoring tenants"
      problemTitle="One green check hides a lot"
      problemIntro="The outages that cost you a customer often happen on one tenant at a time."
      problems={[
        {
          title: "One tenant breaks, the rest are fine",
          description: "A bad deploy, a stuck migration or a full disk on one instance takes down a single customer. Your main health check never notices.",
        },
        {
          title: "Custom domains fail quietly",
          description: "A customer changes DNS or their certificate fails to renew. Their shop shows a browser warning, and you hear about it from their support ticket.",
        },
        {
          title: "The customer finds out first",
          description: "Without a check per hostname, the first alert is an angry email. By then the outage has already been on their screen.",
        },
      ]}
      solutionTitle="How exit1 covers each tenant"
      solutionIntro="One monitor per customer hostname, alerts you can trust, and an API to keep the list in sync."
      solutions={[
        {
          title: "One monitor per hostname",
          description: "Add a check for every customer subdomain and custom domain. Pro covers 1,000 monitors with checks as often as every 15 seconds.",
          icon: <Layers className="w-6 h-6 text-foreground" />,
        },
        {
          title: "SSL on every custom domain",
          description: "Each HTTPS check also reads the certificate. You get a warning before it expires and an alert when it is invalid.",
          icon: <Shield className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Confirmed from a second region",
          description: "When a check fails in one region, the other region (US or EU) probes the same hostname. A failure the second region does not see is ignored.",
          icon: <Globe className="w-6 h-6 text-foreground" />,
        },
        {
          title: "SMS to whoever is on call",
          description: "Send down and recovery alerts by email and webhooks on every plan, plus SMS on Pro. Slack, Discord and Microsoft Teams each use one webhook, and Free has 1.",
          icon: <MessageSquare className="w-6 h-6 text-foreground" />,
        },
        {
          title: "REST API and MCP server",
          description: "Create a check when a customer signs up and delete it when they leave. Or ask your AI assistant to add a list of hostnames through the MCP server.",
          icon: <Code className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Check the page, not just the status",
          description: "Response validation fails a check when the body is wrong, for example a 200 that shows an error page or the word maintenance.",
          icon: <FileCheck className="w-6 h-6 text-foreground" />,
        },
      ]}
      extra={
        <PageSection id="per-tenant" className="py-16 scroll-mt-20">
          <SectionContent size="lg">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
                What one check per customer shows you
              </h2>
              <p className="text-lg text-foreground/70 max-w-2xl mx-auto">
                The homepage is up. Two customers are not. With a monitor per hostname you see which ones,
                and you can tell them before they tell you.
              </p>
            </div>
            <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 font-mono text-sm overflow-x-auto">
              <div className="grid grid-cols-[1fr_auto] gap-x-8 gap-y-3 min-w-max">
                {hostnames.map((row) => (
                  <React.Fragment key={row.host}>
                    <span>{row.host}</span>
                    <span className={row.tone}>{row.status}</span>
                  </React.Fragment>
                ))}
              </div>
            </div>
            <p className="mt-6 text-center text-foreground/60">
              Share the result on a public status page, so customers can check their own instance.
            </p>
          </SectionContent>
        </PageSection>
      }
      plan={{
        key: "pro",
        name: "Pro",
        price: "$24/month",
        summary: "Pro has the room for one monitor per customer, the fastest checks and SMS for on-call.",
        highlights: [
          "1,000 monitors",
          "15-second check intervals",
          "SMS alerts (50 / month)",
          "100 API keys + MCP access",
          "100 webhook integrations",
          "50 status pages, 10 on custom domains",
          "Up to 10 team members",
          "3-year data retention",
        ],
        note: "Fewer customers? Nano is $9/month for 250 monitors with 30-second checks, without SMS.",
      }}
      docs={[
        {
          title: "Create a check with the API",
          description: "The endpoint to call when a customer signs up.",
          href: "https://docs.exit1.dev/api-reference/create-check",
        },
        {
          title: "MCP integration",
          description: "Connect Claude, Cursor or Windsurf and manage checks from your editor.",
          href: "https://docs.exit1.dev/integrations/mcp",
        },
        {
          title: "Peer confirmation",
          description: "How a failure is confirmed from a second region before it alerts.",
          href: "https://docs.exit1.dev/alerting/peer-confirmation",
        },
        {
          title: "SSL monitoring",
          description: "What is checked on each certificate and when you are warned.",
          href: "https://docs.exit1.dev/monitoring/ssl-monitoring",
        },
        {
          title: "SMS alerts",
          description: "Countries covered, and WhatsApp for the rest.",
          href: "https://docs.exit1.dev/alerting/sms-alerts",
        },
        {
          title: "API rate limits",
          description: "Request limits per plan, and how many checks the API can create per minute, hour and day.",
          href: "https://docs.exit1.dev/api-reference/rate-limits",
        },
      ]}
      faq={[
        {
          question: "Why not just monitor our main app URL?",
          answer: "Because tenants fail one at a time. A single customer's instance, subdomain or custom domain certificate can break while the main app stays healthy. A check per hostname catches that.",
        },
        {
          question: "How do I keep the list of hostnames in sync?",
          answer: "Call the REST API from your signup and offboarding code to create and delete checks. For a one-time load, import a CSV file in the app, or ask an AI assistant connected to the exit1 MCP server to add them. API calls are rate limited, and the docs list the numbers.",
        },
        {
          question: "How do you avoid false alarms?",
          answer: "Each check runs from the EU or the US. When a check fails in one region, the other region probes the same hostname, and a failure the second region does not see is ignored. This is on for every check by default.",
        },
        {
          question: "Do you monitor the SSL certificate on customer custom domains?",
          answer: "Yes. Every HTTPS check reads the certificate, so each customer domain you monitor gets expiry warnings and an alert when the certificate is invalid.",
        },
        {
          question: "Who gets alerted?",
          answer: "Email, webhooks, Slack, Discord and Microsoft Teams, plus SMS to the on-call phone on Pro. Up to 10 team members can share a Pro account.",
        },
        {
          question: "Can customers see the status of their own instance?",
          answer: "Yes. Pro includes 50 public status pages, and up to 10 can run on your own domains, such as status.yourproduct.com.",
        },
      ]}
      relatedFeatures={[
        {
          title: "API & Webhooks",
          description: "Manage checks from your own code and send alerts anywhere.",
          href: "/api-webhooks",
          icon: <Code className="w-6 h-6 text-foreground" />,
        },
        {
          title: "MCP Integration",
          description: "Set up and query monitoring from your AI assistant.",
          href: "/mcp",
          icon: <Bot className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Smart Alerting",
          description: "Alert channels, confirmation and flap detection.",
          href: "/alerting",
          icon: <Bell className="w-6 h-6 text-foreground" />,
        },
      ]}
    />
  );
}
