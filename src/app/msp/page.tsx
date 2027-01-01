import React from 'react';
import { Metadata } from 'next';
import { SegmentPage } from '@/components/SegmentPage';
import { PageSection, SectionContent } from '@/components/PageLayout';
import {
  Network,
  Shield,
  Globe,
  Bell,
  LayoutDashboard,
  CalendarClock,
  Activity,
  Wrench,
} from 'lucide-react';

const title = "Outside-In Monitoring for MSPs";
const description = "Watch client VPNs, mail servers, portals and websites from outside their network. HTTP, TCP, UDP, ping, SSL and domain expiry, confirmed from a second region, with a status page per client. Pro is $24/month.";

export const metadata: Metadata = {
  title,
  description,
  keywords: "MSP monitoring, managed service provider uptime monitoring, external monitoring for MSPs, VPN monitoring, mail server monitoring, client status page, TCP port monitoring, ICMP ping monitoring",
  openGraph: {
    title: `${title} | exit1.dev`,
    description,
    type: "website",
    url: "https://exit1.dev/msp",
  },
  twitter: {
    title: `${title} | exit1.dev`,
    description,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/msp",
  },
};

const coverage = [
  { what: "Websites and portals", how: "HTTP/HTTPS with status code and response body checks" },
  { what: "VPN gateways", how: "TCP port for an SSL VPN. For a VPN that only uses UDP, ping the gateway: a UDP port that stays silent counts as up" },
  { what: "Mail servers", how: "TCP on SMTP submission (587) and IMAP (993)" },
  { what: "Remote desktop and line-of-business apps", how: "TCP on the service port" },
  { what: "Certificates", how: "Read on every HTTPS check, warned before expiry" },
  { what: "Domains", how: "Registration expiry alerts" },
];

export default function MspPage() {
  return (
    <SegmentPage
      slug="msp"
      eyebrow="For managed service providers"
      title="Know a client's service is down before they call"
      description="Your RMM sees inside the client network. It does not see what the client's staff and customers see from outside. exit1 checks client VPNs, mail servers, portals and websites from the internet and alerts the tech on call."
      ctaText="Start monitoring client services"
      problemTitle="Inside-only monitoring has a blind spot"
      problemIntro="Agents on the client's machines report healthy while the service is unreachable from outside."
      problems={[
        {
          title: "The firewall is fine, the VPN is not",
          description: "An ISP problem, an expired certificate or a changed firewall rule cuts off remote staff. Every internal check stays green.",
        },
        {
          title: "Renewals slip through",
          description: "A client's domain or certificate expires on a weekend. Mail bounces and the website shows a warning until Monday.",
        },
        {
          title: "The client calls first",
          description: "When the first sign of an outage is a phone call, you start on the back foot, and the client wonders what they pay for.",
        },
      ]}
      solutionTitle="How exit1 fits an MSP"
      solutionIntro="External checks for every client service, alerts that reach the right person, and a page each client can look at."
      solutions={[
        {
          title: "HTTP, TCP, UDP and ping",
          description: "Check websites and portals over HTTP/HTTPS, and VPN gateways, mail servers and other services by TCP port or ICMP ping. UDP checks catch a port that the host reports as closed.",
          icon: <Network className="w-6 h-6 text-foreground" />,
        },
        {
          title: "SSL and domain expiry",
          description: "Every HTTPS check reads the certificate. Domain expiry alerts warn you before a client's registration lapses.",
          icon: <CalendarClock className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Confirmed from a second region",
          description: "A failure in one region is checked again from the other (US or EU) before an alert goes out, so a single network blip does not page anyone.",
          icon: <Globe className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Alerts to the tech on call",
          description: "Email and webhooks on every plan, plus SMS on Pro. Slack, Discord and Microsoft Teams each use one webhook: Free has 1, Nano 10 and Pro 100. Use a webhook to open a ticket in your PSA.",
          icon: <Bell className="w-6 h-6 text-foreground" />,
        },
        {
          title: "A status page per client",
          description: "Give each client a status page with their own services and branding. Pro has 50 pages, up to 10 on the client's own domain.",
          icon: <LayoutDashboard className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Maintenance windows",
          description: "Pause alerts while you patch a client's servers, so planned work does not page the on-call tech.",
          icon: <Wrench className="w-6 h-6 text-foreground" />,
        },
      ]}
      extra={
        <PageSection id="coverage" className="py-16 scroll-mt-20">
          <SectionContent size="lg">
            <div className="text-center mb-12">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
                What to watch for each client
              </h2>
              <p className="text-lg text-foreground/70 max-w-2xl mx-auto">
                A starting point. Each line is one or more monitors, checked from outside the client&apos;s network.
              </p>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {coverage.map((item) => (
                <div key={item.what} className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6">
                  <dt className="text-lg font-semibold mb-2">{item.what}</dt>
                  <dd className="text-foreground/70 leading-relaxed">{item.how}</dd>
                </div>
              ))}
            </dl>
          </SectionContent>
        </PageSection>
      }
      plan={{
        key: "pro",
        name: "Pro",
        price: "$24/month",
        summary: "Pro covers a full client list on one account, with SMS for the on-call tech and room for your team.",
        highlights: [
          "1,000 monitors",
          "15-second check intervals",
          "SMS alerts (50 / month)",
          "100 webhook integrations",
          "50 status pages, 10 on custom domains",
          "Domain expiry alerts",
          "Maintenance mode",
          "Up to 10 team members",
        ],
        note: "Smaller client base? Nano is $9/month for 250 monitors with domain expiry alerts and maintenance mode, without SMS.",
      }}
      docs={[
        {
          title: "TCP and UDP checks",
          description: "Monitor mail servers, SSL VPNs and other ports, and what a UDP check can tell you.",
          href: "https://docs.exit1.dev/monitoring/tcp-udp-checks",
        },
        {
          title: "ICMP (ping) checks",
          description: "Host reachability and latency for devices without a web service.",
          href: "https://docs.exit1.dev/monitoring/icmp-checks",
        },
        {
          title: "Domain intelligence",
          description: "Domain registration expiry tracking and alert thresholds.",
          href: "https://docs.exit1.dev/domain-intelligence",
        },
        {
          title: "Peer confirmation",
          description: "How a failure is confirmed from a second region, and why a firewall must allow both regions.",
          href: "https://docs.exit1.dev/alerting/peer-confirmation",
        },
        {
          title: "Webhook alerts",
          description: "Payloads to feed alerts into your PSA or ticketing tool.",
          href: "https://docs.exit1.dev/alerting/webhook-alerts",
        },
        {
          title: "Microsoft Teams",
          description: "Send alerts to a Teams channel.",
          href: "https://docs.exit1.dev/integrations/teams",
        },
      ]}
      faq={[
        {
          question: "We already have an RMM. Why add this?",
          answer: "An RMM watches from inside the client's network. exit1 watches from the internet, the way remote staff and customers reach the service. It catches ISP outages, firewall changes and expired certificates that an internal agent reports as healthy.",
        },
        {
          question: "Can you monitor a VPN or mail server, not just websites?",
          answer: "Yes. TCP checks connect to any port, such as 443 on an SSL VPN or 587 and 993 on a mail server. ICMP ping covers devices that do not answer on TCP. A UDP check only fails when the host reports the port as closed, so use ping for a VPN that only uses UDP.",
        },
        {
          question: "Do we need to allowlist anything on client firewalls?",
          answer: "Only if the service is restricted by IP. In that case allowlist both monitoring regions, because a failure is confirmed from the second region before it alerts. The IPs are listed in the docs.",
        },
        {
          question: "How do alerts reach the on-call tech?",
          answer: "Email and webhooks on every plan, plus SMS on Pro. Slack, Discord and Microsoft Teams each use one webhook: Free has 1, Nano 10 and Pro 100. A webhook can open a ticket in your PSA.",
        },
        {
          question: "Can each client see their own status?",
          answer: "Yes. Make a status page per client with only their services. Pro includes 50 status pages, and up to 10 can run on the client's own subdomain.",
        },
        {
          question: "Can I try it first?",
          answer: "Pro starts with a 7-day free trial and you can cancel before it ends without being charged. The Free plan covers 50 monitors with 5-minute checks and no card.",
        },
      ]}
      relatedFeatures={[
        {
          title: "ICMP Monitoring",
          description: "Ping-based host availability and latency.",
          href: "/icmp-monitoring",
          icon: <Activity className="w-6 h-6 text-foreground" />,
        },
        {
          title: "SSL Monitoring",
          description: "Certificate validity and expiry warnings.",
          href: "/ssl-monitoring",
          icon: <Shield className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Domain Intelligence",
          description: "Automatic domain expiration alerts.",
          href: "/domain-intelligence",
          icon: <CalendarClock className="w-6 h-6 text-foreground" />,
        },
      ]}
    />
  );
}
