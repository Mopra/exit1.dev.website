import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { 
  Bell, 
  Webhook, 
  Mail, 
  Shield, 
  Zap, 
  Settings,
  Globe,
  BarChart3,
  FileText,
  Shield as ShieldIcon,
  Code
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Website Monitoring Alerts & Notifications - Smart Alerting",
  description: "Smart website monitoring alerts with webhooks, email notifications, and custom rules. Prevent alert fatigue with intelligent suppression and instant notifications. Free alerting for developers.",
  keywords: "monitoring alerts, website alerts, uptime alerts, webhook notifications, email alerts, alert fatigue, instant notifications, free alerting, monitoring notifications",
  openGraph: {
    title: "Website Monitoring Alerts & Notifications - Smart Alerting | exit1.dev",
    description: "Smart website monitoring alerts with webhooks, email notifications, and custom rules. Prevent alert fatigue with intelligent suppression and instant notifications. Free alerting for developers.",
    type: "website",
    url: "https://exit1.dev/alerting",
  },
  twitter: {
    title: "Website Monitoring Alerts & Notifications - Smart Alerting | exit1.dev",
    description: "Smart website monitoring alerts with webhooks, email notifications, and custom rules. Prevent alert fatigue with intelligent suppression and instant notifications. Free alerting for developers.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/alerting",
  },
};

const Alerting = () => {
  const features = [
    {
      title: "Instant Notifications",
      description: "An alert goes out within seconds of a confirmed outage.",
      icon: <Zap className="w-6 h-6 text-foreground" />
    },
    {
      title: "Webhook Alerts",
      description: "Send alerts to your systems via webhooks with JSON payloads and optional HMAC signatures.",
      icon: <Webhook className="w-6 h-6 text-foreground" />
    },
    {
      title: "Email Notifications",
      description: "Receive email alerts with detailed information about issues and recovery.",
      icon: <Mail className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Suppression",
      description: "Prevent alert fatigue with intelligent suppression and rate limiting.",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "Custom Rules",
      description: "Choose which events alert you, and how many failures in a row it takes for each check.",
      icon: <Settings className="w-6 h-6 text-foreground" />
    },
    {
      title: "Multiple Channels",
      description: "Send alerts by email and webhooks, plus SMS and WhatsApp on Pro.",
      icon: <Bell className="w-6 h-6 text-foreground" />
    }
  ];

  const included = [
    {
      feature: "Alerts within seconds of a confirmed outage",
      exit1: true
    },
    {
      feature: "Webhook support",
      exit1: true
    },
    {
      feature: "HMAC signatures",
      exit1: true
    },
    {
      feature: "Alert settings per check",
      exit1: true
    },
    {
      feature: "Channels",
      exit1: "Email and webhooks (Slack, Discord, Teams), plus SMS and WhatsApp on Pro"
    },
    {
      feature: "Test alert functionality",
      exit1: true
    },
    {
      feature: "Email settings and webhooks in the API",
      exit1: true
    },
    {
      feature: "On the free plan",
      exit1: "Email and 1 webhook"
    },
    {
      feature: "Email alerts included",
      exit1: "300 a month on Free, up to 10,000 on Pro"
    }
  ];

  const faq = [
    {
      question: "How quickly do I get notified when my website goes down?",
      answer: "It depends on your check interval: 5 minutes on Free, down to 15 seconds on Pro. After the first failed check we check again every 30 seconds. By default we alert after 4 failures in a row (3 for checks made through the API), which takes a minute or two. Then the alert goes out within seconds."
    },
    {
      question: "What's the difference between webhooks and email alerts?",
      answer: "Webhooks send instant HTTP POST requests to your systems with detailed JSON payloads, perfect for integrating with Slack, Discord, or custom applications. Email alerts provide human-readable notifications with issue details and recovery information. You can use both simultaneously."
    },
    {
      question: "How do you prevent alert spam and fatigue?",
      answer: "A check must fail several times in a row before we alert: 4 by default in the app, and you can change it per check. The other region tests the address too. Repeats of the same down or up alert for the same check are held back for 1 minute by email and SMS, and for 5 minutes on webhooks. You choose which events alert you."
    },
    {
      question: "Can I customize the alert messages and payloads?",
      answer: "The content is fixed. Webhooks send JSON with the check, status code, response time and error, and you can add your own headers, for example for authentication. Emails can be HTML or plain text."
    },
    {
      question: "Do you support HMAC signatures for webhook security?",
      answer: "Yes, we provide optional HMAC signatures for webhook payloads. This allows you to verify that alerts are genuinely from exit1.dev and haven't been tampered with. The signature is included in the X-Exit1-Signature header."
    },
    {
      question: "Can I test my alert configurations?",
      answer: "Absolutely. You can send test webhook payloads and test emails to verify your alert configurations work correctly. This helps ensure your integrations are set up properly before real issues occur."
    },
    {
      question: "What happens when my website comes back online?",
      answer: "You'll receive recovery notifications when your website comes back online. The recovery email says how long the site was down. You can configure whether to receive recovery notifications separately from downtime alerts."
    },
    {
      question: "Can I set different alert rules for different websites?",
      answer: "Yes. For each check you can choose the channels and how many failures in a row it takes before we alert. On Pro you can also add extra recipients to a check."
    }
  ];

  const technicalDetails = {
    architecture: "Alerts are sent straight from our check servers in Frankfurt and Boston. Webhooks use HTTP POST with a 10 second timeout. A failed delivery is queued and tried again.",
    performance: "Alerts leave within seconds of a confirmed outage. Failed webhooks are retried for about 24 hours, with growing pauses. If your endpoint answers 401, 403, 404 or 410, we stop that webhook and email you. Save it again to restart it.",
    api: "Alerting API allows programmatic management of webhooks and email settings. RESTful endpoints with API key authentication (X-Api-Key header). Rate limits depend on the plan: from 5 requests/minute and 500/day per API key on Free to 60/minute and 5,000/day on Pro. Each endpoint has its own lower limit too. SMS and WhatsApp are set up in the app."
  };

  const relatedFeatures = [
    {
      title: "Live Checks",
      description: "Streamed probes paint in your browser the moment they finish. Drag-to-zoom chart and per-stage DNS / Connect / TLS / TTFB phases.",
      href: "/live-checks",
      icon: <Globe className="w-6 h-6 text-foreground" />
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
      title: "SSL Monitoring",
      description: "Alerts before an SSL certificate expires, and when it has expired. On for every HTTPS check.",
      href: "/ssl-monitoring",
      icon: <ShieldIcon className="w-6 h-6 text-foreground" />
    },
    {
      title: "US & EU Monitoring",
      description: "Checks run from Frankfurt, or from Boston on Nano and Pro. The other region confirms a failure before you are alerted.",
      href: "/global-monitoring",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "API Integration",
      description: "Integrate monitoring and alerting into your workflows with our comprehensive REST API.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "Website Monitoring Alerts",
          description: "Smart website monitoring alerts with webhooks, email notifications, and custom rules. Prevent alert fatigue with intelligent suppression and instant notifications. Free alerting for developers.",
          url: "https://exit1.dev/alerting",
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
          category: "Website Alerting",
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
        title="Alerts That Actually Work"
        subtitle="Instant notifications, smart suppression"
        description="Get notified when things really break. Webhooks, email and your own rules: alerts that wake you up without driving you crazy. Included on the free plan."
        features={features}
        ctaText="Set Up Alerts"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Website Monitoring Alerts & Notifications - Smart Alerting | exit1.dev"
        seoDescription="Smart website monitoring alerts with webhooks, email notifications, and custom rules. Prevent alert fatigue with intelligent suppression and instant notifications. Free alerting for developers."
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
relatedFeatures={relatedFeatures}
        nanoUpgrade={{
          title: "Want SMS alerts and team notifications?",
          description: "Get a text when your site goes down, even when you are away from your inbox. API + MCP access is on every plan including Free; Slack, Discord and Microsoft Teams work on every plan through webhooks (1 in total on Free), and Pro adds SMS alerts for $24/month."
        }}
      />
    </>
  );
};

export default Alerting;
