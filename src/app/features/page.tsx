import { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Activity, Globe, Radio, Shield, Bell, BarChart3, FileText, Code, Bot, Webhook, Lock, Search, BadgeCheck } from "lucide-react";
import { PageContainer, PageSection, PageShell, SectionContent } from "@/components/PageLayout";

export const metadata: Metadata = {
  title: "Features - Uptime Monitoring Platform",
  description: "Explore all exit1.dev features: uptime monitoring, real-time alerts, checks from the US and EU, SSL tracking, domain intelligence, status pages, analytics, API & webhooks, and MCP integration.",
  keywords: "uptime monitoring features, website monitoring features, SSL monitoring, domain monitoring, status pages, monitoring API, monitoring alerts",
  openGraph: {
    title: "Features - Uptime Monitoring Platform | exit1.dev",
    description: "Explore all exit1.dev features: uptime monitoring, real-time alerts, checks from the US and EU, SSL tracking, domain intelligence, status pages, analytics, API & webhooks, and MCP integration.",
    type: "website",
    url: "https://exit1.dev/features",
  },
  alternates: {
    canonical: "https://exit1.dev/features",
  },
};

const sections = [
  {
    title: "Monitoring",
    features: [
      {
        name: "Uptime Monitoring",
        href: "/free-uptime-monitor",
        description: "HTTP, HTTPS, and endpoint checks with support for all methods, custom headers, and body validation.",
        icon: <Activity className="w-6 h-6 text-foreground" />,
      },
      {
        name: "Live Checks",
        href: "/live-checks",
        description: "Streamed probes over WebSocket: new results appear as they finish, drag-to-zoom chart, per-stage DNS / Connect / TLS / TTFB phases, CSV + JSON export.",
        icon: <Radio className="w-6 h-6 text-foreground" />,
      },
      {
        name: "US & EU Monitoring",
        href: "/global-monitoring",
        description: "Checks run from Frankfurt, or from Boston on Nano and Pro. The other region confirms a failure before you are alerted.",
        icon: <Globe className="w-6 h-6 text-foreground" />,
      },
      {
        name: "Domain Intelligence",
        href: "/domain-intelligence",
        description: "Alerts before a domain registration expires, and when it is renewed. On Nano and Pro.",
        icon: <Search className="w-6 h-6 text-foreground" />,
      },
      {
        name: "Smart Alerting",
        href: "/alerting",
        description: "Configurable notifications via email, Slack, Discord, Teams, and webhooks. SMS and WhatsApp on Pro.",
        icon: <Bell className="w-6 h-6 text-foreground" />,
      },
    ],
  },
  {
    title: "Protocols",
    features: [
      {
        name: "SSL Monitoring",
        href: "/ssl-monitoring",
        description: "Reminders before a certificate expires, and an alert when it has expired.",
        icon: <Shield className="w-6 h-6 text-foreground" />,
      },
      {
        name: "ICMP Monitoring",
        href: "/icmp-monitoring",
        description: "Ping-based host availability and latency measurement.",
        icon: <Activity className="w-6 h-6 text-foreground" />,
      },
      {
        name: "WebSocket Monitoring",
        href: "/websocket-monitoring",
        description: "WS/WSS handshake and connection checks for real-time services.",
        icon: <Code className="w-6 h-6 text-foreground" />,
      },
    ],
  },
  {
    title: "Platform",
    features: [
      {
        name: "Status Pages",
        href: "/status-pages",
        description: "Public status pages to share service health with your customers.",
        icon: <Globe className="w-6 h-6 text-foreground" />,
      },
      {
        name: "Analytics & Reports",
        href: "/analytics",
        description: "Uptime, outages and downtime for any period of up to 90 days. SLA and client reports on Pro.",
        icon: <BarChart3 className="w-6 h-6 text-foreground" />,
      },
      {
        name: "Logs",
        href: "/logs",
        description: "60 days to 3 years of logs, with error search and filters.",
        icon: <FileText className="w-6 h-6 text-foreground" />,
      },
      {
        name: "API & Webhooks",
        href: "/api-webhooks",
        description: "REST API and webhooks for automation, on every plan.",
        icon: <Webhook className="w-6 h-6 text-foreground" />,
      },
      {
        name: "MCP Integration",
        href: "/mcp",
        description: "Query your monitors from AI assistants via the Model Context Protocol.",
        icon: <Bot className="w-6 h-6 text-foreground" />,
      },
      {
        name: "Status Badges",
        href: "/badges",
        description: "Embeddable SVG badges showing status, uptime, and response time.",
        icon: <BadgeCheck className="w-6 h-6 text-foreground" />,
      },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <PageShell>
      <PageContainer>
        <PageSection className="pt-36 pb-16">
          <SectionContent className="p-8 sm:p-12 text-center">
            <h1 className="text-5xl sm:text-6xl font-bold mb-6 tracking-tight">
              Everything you need to stay online
            </h1>
            <p className="text-xl text-foreground/70 max-w-2xl mx-auto leading-relaxed">
              Monitoring, alerting, analytics, and integrations, all in one platform.
            </p>
          </SectionContent>
        </PageSection>

        {sections.map((section) => (
          <PageSection key={section.title} className="py-16">
            <SectionContent size="xl" className="px-8 sm:px-12">
              <h2 className="text-sm font-medium uppercase tracking-widest text-foreground/40 mb-10">
                {section.title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-foreground/[0.06] rounded-2xl overflow-hidden">
                {section.features.map((feature) => (
                  <Link
                    key={feature.href}
                    href={feature.href}
                    className="group bg-background p-8 hover:bg-foreground/[0.03] transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-foreground/5 flex items-center justify-center mb-4 group-hover:bg-foreground/10 transition-colors">
                      {feature.icon}
                    </div>
                    <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
                      {feature.name}
                      <ArrowRight className="w-4 h-4 text-foreground/0 group-hover:text-foreground/60 transition-colors" />
                    </h3>
                    <p className="text-sm text-foreground/50 leading-relaxed">
                      {feature.description}
                    </p>
                  </Link>
                ))}
              </div>
            </SectionContent>
          </PageSection>
        ))}
      </PageContainer>
    </PageShell>
  );
}
