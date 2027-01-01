import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import {
  Activity,
  Clock,
  Globe,
  BarChart3,
  Bell,
  Shield,
  Server,
  Gauge,
  FileText,
  Code,
  Network,
  MapPin
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Free ICMP Ping Monitoring | Network Uptime & Latency Checks",
  description: "Monitor network hosts with free ICMP ping checks. Track uptime, round-trip latency, and TTL for servers, routers, and infrastructure. Instant alerts when hosts go down. No credit card required.",
  keywords: "ICMP monitoring, ping monitoring, network monitoring, free ping monitor, host availability, latency monitoring, RTT monitoring, server ping, uptime monitoring, infrastructure monitoring",
  openGraph: {
    title: "Free ICMP Ping Monitoring | Network Uptime & Latency Checks | exit1.dev",
    description: "Monitor network hosts with free ICMP ping checks. Track uptime, round-trip latency, and TTL for servers, routers, and infrastructure. Instant alerts when hosts go down.",
    type: "website",
    url: "https://exit1.dev/icmp-monitoring",
  },
  twitter: {
    title: "Free ICMP Ping Monitoring | Network Uptime & Latency Checks | exit1.dev",
    description: "Monitor network hosts with free ICMP ping checks. Track uptime, round-trip latency, and TTL for servers, routers, and infrastructure. Instant alerts when hosts go down.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/icmp-monitoring",
  },
};

const ICMPMonitoring = () => {
  const features = [
    {
      title: "ICMP Ping Checks",
      description: "Send ICMP Echo requests to any public host. Know instantly when servers, routers, or network devices become unreachable.",
      icon: <Activity className="w-6 h-6 text-foreground" />
    },
    {
      title: "Round-Trip Latency",
      description: "Track precise round-trip time in milliseconds for every check. Spot latency spikes and network degradation early.",
      icon: <Gauge className="w-6 h-6 text-foreground" />
    },
    {
      title: "TTL & Routing Insights",
      description: "Capture Time-To-Live values with each ping to detect routing changes and diagnose network path issues.",
      icon: <Network className="w-6 h-6 text-foreground" />
    },
    {
      title: "Geographic Enrichment",
      description: "Results show the target's location, ASN and network provider when we can look them up.",
      icon: <MapPin className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Failure Detection",
      description: "Automatic 30-second re-checks on first failure. An alert goes out after several failures in a row: 4 by default in the app, and you can change it.",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "Frankfurt and Boston",
      description: "Ping hosts from Frankfurt, or from Boston on Nano and Pro. The other region confirms a failure before you are alerted.",
      icon: <Globe className="w-6 h-6 text-foreground" />
    }
  ];

  const included = [
    {
      feature: "Free ICMP ping monitoring",
      exit1: true
    },
    {
      feature: "Round-trip latency tracking",
      exit1: true
    },
    {
      feature: "TTL in the log details",
      exit1: true
    },
    {
      feature: "Target location and network",
      exit1: "When we can look them up"
    },
    {
      feature: "Failures confirmed before we alert",
      exit1: true
    },
    {
      feature: "Sub-minute check intervals",
      exit1: "30-sec on Nano ($9/mo), 15-sec on Pro"
    },
    {
      feature: "Alerts by email and webhook",
      exit1: "Every plan, SMS on Pro"
    },
    {
      feature: "No credit card required",
      exit1: true
    },
    {
      feature: "Combine with HTTP/TCP/UDP checks",
      exit1: true
    }
  ];

  const faq = [
    {
      question: "What is ICMP ping monitoring?",
      answer: "ICMP ping monitoring sends Internet Control Message Protocol Echo Request packets to a target host and waits for an Echo Reply. It's a simple way to check if a network host is reachable and measure the round-trip latency between your monitoring location and the target."
    },
    {
      question: "Is ICMP monitoring included in the free tier?",
      answer: "Yes, ICMP ping monitoring is available on every plan. Free: 50 monitors with 5-minute intervals. Indie ($4/mo): 100 monitors with 1-minute intervals. Nano ($9/mo): 250 monitors with 30-second intervals. Pro ($24/mo): 1,000 monitors with 15-second intervals."
    },
    {
      question: "When should I use ICMP checks instead of HTTP checks?",
      answer: "Use ICMP checks for monitoring network infrastructure like routers, switches, firewalls, DNS servers, and bare-metal hosts that don't run HTTP services. For websites, APIs, and web applications, use HTTP or API checks instead, as they validate application-level health rather than just network reachability."
    },
    {
      question: "Can some hosts block ICMP ping?",
      answer: "Yes, some firewalls and network configurations block ICMP traffic. If a host blocks ping requests, ICMP checks will report it as down even though the host may be running. In those cases, use TCP or HTTP checks instead. Cloud servers often block ping until you allow it in the firewall."
    },
    {
      question: "What metrics do ICMP checks provide?",
      answer: "Each ICMP check records the round-trip time (RTT) in milliseconds, the TTL (Time To Live) value from the ICMP reply, the resolved IP address, and the target's location, ASN and network provider when we can look them up. History keeps every failure and status change, plus about one sample an hour."
    },
    {
      question: "How does exit1.dev prevent false ping alerts?",
      answer: "When a ping check fails, exit1.dev automatically checks again every 30 seconds. The other region pings the host too. An alert goes out after several failures in a row: 4 by default in the app, 3 for checks made through the API, and you can change it. That filters out most short network blips."
    },
    {
      question: "Can I monitor the same host with both ICMP and HTTP checks?",
      answer: "Absolutely. Combining ICMP ping checks with HTTP or TCP checks gives you full-stack visibility. If your HTTP check fails but the ICMP ping succeeds, you know the host is reachable but the application has an issue. If both fail, it's likely a network or infrastructure problem."
    },
    {
      question: "What alert channels are supported for ICMP checks?",
      answer: "ICMP checks support the same alert channels as all other check types: email (all plans), SMS (Pro), and webhooks (all plans). Slack, Discord, and Microsoft Teams work on every plan, and each uses one webhook: Free has 1 in total. Webhooks integrate with PagerDuty, Opsgenie, and any other webhook-enabled platform."
    }
  ];

  const technicalDetails = {
    architecture: "ICMP monitoring runs on the same infrastructure as all exit1.dev checks. Each check sends 3 ICMP Echo Requests by default (you can choose 1 to 5) and fails only if none is answered. The response time is the average. Failures, status changes and hourly samples are kept for as long as your plan stores history.",
    performance: "A ping is a few small packets, so it puts almost no load on your host. Every check has a fixed time limit, so a host that never answers does not hold anything up.",
    api: "ICMP checks are fully supported through the exit1.dev REST API. Create, update, delete, and query ping monitors programmatically. Access check history and response times via API endpoints. TTL is shown in the log details in the app. Requests authenticate with an API key in the X-Api-Key header, with rate limits from 5 requests/minute and 500/day per key on Free to 60/minute and 5,000/day on Pro."
  };

  const relatedFeatures = [
    {
      title: "Live Checks",
      description: "Streamed probes paint in your browser the moment they finish. Drag-to-zoom chart and per-stage DNS / Connect / TLS / TTFB phases.",
      href: "/live-checks",
      icon: <Clock className="w-6 h-6 text-foreground" />
    },
    {
      title: "US & EU Monitoring",
      description: "Checks run from Frankfurt, or from Boston on Nano and Pro. The other region confirms a failure before you are alerted.",
      href: "/global-monitoring",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Alerting",
      description: "Configure webhooks, email alerts, and custom notification rules to stay informed about issues.",
      href: "/alerting",
      icon: <Bell className="w-6 h-6 text-foreground" />
    },
    {
      title: "Analytics & Reports",
      description: "Uptime, outages and downtime for any period of up to 90 days. SLA and client reports on Pro.",
      href: "/analytics",
      icon: <BarChart3 className="w-6 h-6 text-foreground" />
    },
    {
      title: "Comprehensive Logs",
      description: "Every failure and status change, plus an hourly sample, with error search, filters and export.",
      href: "/logs",
      icon: <FileText className="w-6 h-6 text-foreground" />
    },
    {
      title: "API Integration",
      description: "Integrate monitoring data into your workflows with our comprehensive REST API.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "ICMP Ping Monitoring",
          description: "Monitor network hosts with free ICMP ping checks. Track uptime, round-trip latency, and TTL for servers, routers, and infrastructure. Instant alerts when hosts go down.",
          url: "https://exit1.dev/icmp-monitoring",
          brand: {
            "@type": "Brand",
            name: "exit1.dev"
          },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock"
          },
          category: "Network Monitoring",
          features: features.map(f => f.title),
        }}
      />

      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map(item => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer
            }
          }))
        }}
      />

      <ProductPage
        title="ICMP Ping Monitoring for Your Infrastructure"
        subtitle="Network reachability, latency tracking, and instant alerts"
        description="Monitor any host on the internet with ICMP ping checks. Track round-trip latency, detect outages, and get alerted when servers, routers, or network devices go down. Included on every plan, Free too."
        features={features}
        ctaText="Start Ping Monitoring"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Free ICMP Ping Monitoring | Network Uptime & Latency Checks | exit1.dev"
        seoDescription="Monitor network hosts with free ICMP ping checks. Track uptime, round-trip latency, and TTL for servers, routers, and infrastructure. Instant alerts when hosts go down."
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
        nanoUpgrade={{
          title: "Need faster ping checks?",
          description: "Upgrade to Indie for 1-minute ICMP check intervals, or Pro for 15-second checks across 1,000 monitors, SMS alerts and 3-year data retention."
        }}
      />
    </>
  );
};

export default ICMPMonitoring;
