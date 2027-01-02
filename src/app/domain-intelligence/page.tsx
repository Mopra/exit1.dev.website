import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { 
  Globe, 
  Clock, 
  AlertTriangle, 
  Bell, 
  Search, 
  RefreshCw,
  Shield,
  BarChart3,
  FileText,
  Code,
  Zap
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Domain Intelligence - Automatic Domain Expiration Monitoring",
  description: "Never lose a domain to an expired registration again. Automatic domain expiration monitoring with smart alerts at 30, 14, 7, and 1 day before expiry. No spreadsheets, and no renewal mail lost in spam.",
  keywords: "domain expiration monitoring, domain expiry alerts, domain renewal reminders, RDAP monitoring, domain tracking, domain management, domain expiration checker, domain expiry notification",
  openGraph: {
    title: "Domain Intelligence - Automatic Domain Expiration Monitoring | exit1.dev",
    description: "Never lose a domain to an expired registration again. Automatic domain expiration monitoring with smart alerts at 30, 14, 7, and 1 day before expiry.",
    type: "website",
    url: "https://exit1.dev/domain-intelligence",
  },
  twitter: {
    title: "Domain Intelligence - Automatic Domain Expiration Monitoring | exit1.dev",
    description: "Never lose a domain to an expired registration again. Automatic domain expiration monitoring with smart alerts at 30, 14, 7, and 1 day before expiry.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/domain-intelligence",
  },
};

const DomainIntelligence = () => {
  const features = [
    {
      title: "Zero Setup Required",
      description: "Domains are auto-detected from the URLs you're already monitoring. Enable it and it just works.",
      icon: <Zap className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Alert Timing",
      description: "Get notified at 30, 14, 7, and 1 day before expiry. Customizable thresholds per domain.",
      icon: <Bell className="w-6 h-6 text-foreground" />
    },
    {
      title: "Intelligent Check Frequency",
      description: "Weekly checks for far-off dates, several times a day as the deadline comes close.",
      icon: <Clock className="w-6 h-6 text-foreground" />
    },
    {
      title: "Real-Time Dashboard",
      description: "Color-coded status indicators, sortable views, search and filter across all domains.",
      icon: <Search className="w-6 h-6 text-foreground" />
    },
    {
      title: "Renewal Detection",
      description: "Automatically detects when domains are renewed and sends confirmation. No more guessing.",
      icon: <RefreshCw className="w-6 h-6 text-foreground" />
    },
    {
      title: "Multi-Channel Alerts",
      description: "Email and webhooks for Slack, Discord or your own endpoint. SMS on Pro.",
      icon: <AlertTriangle className="w-6 h-6 text-foreground" />
    }
  ];

  const included = [
    {
      feature: "Integrated with uptime monitoring",
      exit1: true
    },
    {
      feature: "Auto-detect domains from checks",
      exit1: true
    },
    {
      feature: "Smart check frequency scaling",
      exit1: true
    },
    {
      feature: "RDAP, with WHOIS as backup",
      exit1: true
    },
    {
      feature: "Multi-channel alerts",
      exit1: "Email, webhooks, SMS on Pro"
    },
    {
      feature: "Automatic renewal detection",
      exit1: true
    },
    {
      feature: "Same app as your other monitoring",
      exit1: true
    },
    {
      feature: "Rich domain information (registrar, nameservers, status)",
      exit1: true
    },
    {
      feature: "Bulk enable",
      exit1: "Up to 1,000 checks at a time"
    },
    {
      feature: "Wide TLD support",
      exit1: "Where the registry publishes expiry dates"
    }
  ];

  const faq = [
    {
      question: "What TLDs are supported?",
      answer: "Domain Intelligence supports .com, .net, .org, .io, .dev, .co, .ai, .co.uk and many more. Some country registries, such as .au, do not publish expiry dates. For those, .com.au included, we can't warn you, and the app shows the date as N/A."
    },
    {
      question: "How often are domains checked?",
      answer: "Check frequency scales with urgency. More than 90 days out: weekly. 31 to 90 days: every 3 days. 8 to 30 days: daily. 2 to 7 days: about twice a day. Last day: up to four times."
    },
    {
      question: "Can I customize when I receive alerts?",
      answer: "Yes. By default we alert at 30, 14, 7, and 1 day before expiry, and again if the domain expires. You can customize these thresholds for each domain to match your renewal workflow."
    },
    {
      question: "What notification channels are available?",
      answer: "Email with detailed HTML and urgency indicators, SMS for concise alerts on Pro, and webhooks including pre-formatted Slack and Discord messages. You can also set up custom webhook endpoints for your own automation."
    },
    {
      question: "Do I need to manually enter my domains?",
      answer: "No. Domain Intelligence automatically extracts domains from the URLs you're already monitoring. Just enable it on your existing checks."
    },
    {
      question: "What happens if I renew my domain?",
      answer: "When the expiry date moves forward by more than 30 days, we send you a confirmation and your warnings start over for the new date. Many registries move the date by themselves right after a domain expires. We do not count that grace period as a renewal."
    },
    {
      question: "What domain information do you provide?",
      answer: "For each domain you see: days until expiry, exact expiration date, registrar name and URL, domain creation date, last update date, nameservers, and registry status codes. Everything you need in one place."
    },
    {
      question: "Is this included in the free plan?",
      answer: "No. Domain Intelligence is on Nano ($9/month) and Pro ($24/month)."
    }
  ];

  const technicalDetails = {
    architecture: "We use the modern RDAP protocol where the registry offers it, and WHOIS where it does not. Subdomains are automatically resolved to root domains for accurate tracking.",
    performance: "The closer the expiry date, the more often we check: from weekly for far-off dates to several times in the last day.",
    api: "The REST API returns the domain, registrar, expiry date and days left for each check, and can create domain checks. Alert days are set in the app. Requests use an API key in the X-Api-Key header."
  };

  const relatedFeatures = [
    {
      title: "SSL Monitoring",
      description: "Alerts before an SSL certificate expires, and when it has expired. On for every HTTPS check.",
      href: "/ssl-monitoring",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "Live Checks",
      description: "Streamed probes paint in your browser the moment they finish. Drag-to-zoom chart and per-stage DNS / Connect / TLS / TTFB phases.",
      href: "/live-checks",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Alerting",
      description: "Email, webhooks and your own rules for when to alert. SMS on Pro.",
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
      description: "Every failure and status change, plus an hourly sample, with error search and filters.",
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
          name: "Domain Intelligence - Domain Expiration Monitoring",
          description: "Automatic domain expiration monitoring with smart alerts. Never lose a domain to an expired registration again. Integrated with uptime monitoring for complete website health visibility.",
          url: "https://exit1.dev/domain-intelligence",
          brand: {
            "@type": "Brand",
            name: "exit1.dev"
          },
          offers: {
            "@type": "Offer",
            price: "9",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock"
          },
          category: "Domain Monitoring",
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
        title="Never Lose a Domain Again"
        subtitle="Automatic expiration monitoring, smart alerts, zero setup"
        description="A business can lose the domain its whole brand is built on because one renewal email got buried in spam. Domain Intelligence tracks when your domains expire and warns you in good time."
        features={features}
        ctaText="Start Monitoring Domains"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Domain Intelligence - Automatic Domain Expiration Monitoring | exit1.dev"
        seoDescription="Never lose a domain to an expired registration again. Automatic domain expiration monitoring with smart alerts at 30, 14, 7, and 1 day before expiry."
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
        nanoUpgrade={{
          title: "Domain Intelligence is a Nano Feature",
          description: "Get automatic domain expiration monitoring, smart alerts, and renewal detection starting with Nano: $9 a month, or $84 a year. Included on Pro too."
        }}
      />
    </>
  );
};

export default DomainIntelligence;
