import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import {
  Clock,
  Globe,
  Shield,
  Bell,
  Database,
  FileText,
  BarChart3,
  Cable,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Free Uptime Monitor - 50 Free Monitors & 5-Minute Checks',
  description:
    'exit1.dev is the blunt, free uptime monitor. 50 monitors with 5-minute checks, instant webhook + email alerts, SSL coverage, REST API + MCP. Upgrade to Indie ($4/mo) for 100 monitors and 1-minute checks, Nano ($9/mo) for 250 monitors at 30 seconds, or Pro ($24/mo) for 1,000 monitors at 15 seconds and 3-year retention. No fake free tier.',
  keywords:
    'free uptime monitor, uptime monitoring, uptime robot alternative, free website uptime monitoring, free api monitoring',
  openGraph: {
    title: 'Free Uptime Monitor - 50 Free Monitors & 5-Minute Checks | exit1.dev',
    description:
      '50 free monitors, 5-minute checks, webhook + email alerts, SSL, API access, and analytics. Paid plans scale to 1,000 monitors and 15-second checks. The free uptime monitor built for people who actually ship.',
    type: 'website',
    url: 'https://exit1.dev/free-uptime-monitor',
  },
  twitter: {
    title: 'Free Uptime Monitor - 50 Free Monitors & 5-Minute Checks | exit1.dev',
    description:
      '50 free monitors, 5-minute checks, webhook + email alerts, SSL, API access, and analytics. Paid plans scale to 1,000 monitors and 15-second checks. The free uptime monitor built for people who actually ship.',
    card: 'summary_large_image',
  },
  alternates: {
    canonical: 'https://exit1.dev/free-uptime-monitor',
  },
};

const FreeUptimeMonitorPage = () => {
  const features = [
    {
      title: '50 free monitors, zero invoices',
      description: 'Track up to 50 sites, APIs, or endpoints on the free tier. Need more? Indie gives 100 at 1-minute checks, Nano 250 at 30 seconds, Pro 1,000 at 15 seconds.',
      icon: <Globe className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'Fast check intervals',
      description: '5-minute checks free, 1-minute on Indie, 30-second on Nano, 15-second on Pro. A second region confirms a failure before you are alerted.',
      icon: <Clock className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'Webhook + email alerts free forever',
      description: 'Plug straight into Slack, PagerDuty, Opsgenie, or your own automation. Free has one webhook, and email on top.',
      icon: <Bell className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'Advanced checks without upsells',
      description: 'Custom headers, auth tokens, JSON body assertions, keyword checks. All in the free tier because it should be.',
      icon: <Shield className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'Your data, readable',
      description: '60 days of history on Free and up to 3 years on Pro. API access is on every plan, and Pro adds a bulk CSV export for audits and SLAs.',
      icon: <Database className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'No agents to install',
      description: 'We check your site from outside. Nothing is added to your pages, and our checks do not track your visitors.',
      icon: <Shield className="w-6 h-6 text-foreground" />,
    },
  ];

  const included = [
    {
      feature: 'Free monitors',
      exit1: '50 (up to 1,000 on paid)',
    },
    {
      feature: 'Sub-minute intervals',
      exit1: '30-sec on Nano ($9/mo), 15-sec on Pro',
    },
    {
      feature: 'Webhook + email alerts',
      exit1: 'Included, 1 webhook on Free',
    },
    {
      feature: 'Log retention',
      exit1: '60 days free, 3 years on Pro',
    },
    {
      feature: 'JSON/content validation',
      exit1: true,
    },
    {
      feature: 'SSL monitoring',
      exit1: true,
    },
    {
      feature: 'API access',
      exit1: true,
    },
    {
      feature: 'Price',
      exit1: 'Free, $4, $9 or $24 a month',
    }
  ];

  const faq = [
    {
      question: 'Is this really a free uptime monitor?',
      answer:
        'Yes. The free tier gives you 50 monitors with 5-minute checks, plus an API key and MCP access. Need more? Indie ($4/mo) unlocks 100 monitors and 1-minute checks, Nano ($9/mo) scales to 250 monitors at 30 seconds, and Pro ($24/mo) goes to 1,000 monitors at 15 seconds with 3-year retention and SMS. Abuse gets throttled, legitimate usage stays free.',
    },
    {
      question: 'How fast are the uptime checks?',
      answer:
        'Free monitors check every 5 minutes. Indie runs every minute, Nano every 30 seconds and Pro every 15 seconds. If you prefer a calmer cadence, switch any monitor to hourly or daily checks.',
    },
    {
      question: 'Do I need to pay extra for alerts or integrations?',
      answer:
        'No. Email and webhook alerts are included. Send them to Slack, Discord, PagerDuty, Opsgenie, or your own automation. Free has one webhook, Indie 3, Nano 10 and Pro 100.',
    },
    {
      question: 'What about SSL certificate expiry checks?',
      answer:
        'They are baked in. Every HTTPS check also watches its certificate, so you do not lose traffic to an expired certificate.',
    },
    {
      question: 'Can I migrate from UptimeRobot or Pingdom easily?',
      answer:
        'Yes. Paste or upload your list with Bulk Import, then add your alert address or webhook.',
    },
  ];

  const technicalDetails = {
    architecture:
      'Dedicated servers in Frankfurt and Boston run the checks. Boring tech we control, so uptime monitoring stays predictable.',
    performance:
      'A failed check is repeated after 30 seconds and tested from a second region before you are alerted.',
    api:
      'REST API with API key auth for creating monitors and reading status, history and statistics. Free has one API key; rate limits are 5 requests/minute and 500/day per key.',
  };

  const relatedFeatures = [
    {
      title: 'Analytics & Reports',
      description: 'See uptime, outages and downtime for any period. SLA and client reports are on Pro.',
      href: '/analytics',
      icon: <BarChart3 className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'Comprehensive Logs',
      description: 'Search failures, status changes and hourly samples. Bulk CSV export is on Pro.',
      href: '/logs',
      icon: <FileText className="w-6 h-6 text-foreground" />,
    },
    {
      title: 'Automation Webhooks',
      description: 'Trigger PagerDuty, Opsgenie, or custom workflows with signed webhook payloads.',
      href: '/alerting',
      icon: <Cable className="w-6 h-6 text-foreground" />,
    },
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: 'Free Uptime Monitor',
          description:
            'Free uptime monitoring with up to 50 monitors, 5-minute checks, API access, and instant alerts. Paid plans scale up to 1,000 monitors with 15-second checks.',
          url: 'https://exit1.dev/free-uptime-monitor',
          brand: {
            '@type': 'Brand',
            name: 'exit1.dev',
          },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
          },
          category: 'Website Monitoring',
          features: features.map((feature) => feature.title),
        }}
      />

      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        }}
      />

      <ProductPage
        title="Free Uptime Monitor"
        subtitle="50 free monitors. 5-minute checks. No strings."
        description="Alerts, SSL monitoring and uptime history are all on the free plan. You pay when you need more monitors, faster checks or extras like SMS."
        features={features}
        ctaText="Start monitoring for free"
        ctaHref="https://app.exit1.dev/"
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default FreeUptimeMonitorPage;
