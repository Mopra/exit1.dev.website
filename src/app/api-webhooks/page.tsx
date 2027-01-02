import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { 
  Code, 
  Webhook, 
  Shield, 
  Zap, 
  Database, 
  Settings,
  Globe,
  BarChart3,
  FileText,
  Bell,
  Shield as ShieldIcon
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Website Monitoring API & Webhooks - REST API Integration",
  description: "Integrate website monitoring into your workflows with our comprehensive REST API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access for developers.",
  keywords: "monitoring API, webhooks, REST API, monitoring integration, API access, webhook notifications, monitoring automation, free API, monitoring webhooks",
  openGraph: {
    title: "Website Monitoring API & Webhooks - REST API Integration | exit1.dev",
    description: "Integrate website monitoring into your workflows with our comprehensive REST API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access for developers.",
    type: "website",
    url: "https://exit1.dev/api-webhooks",
  },
  twitter: {
    title: "Website Monitoring API & Webhooks - REST API Integration | exit1.dev",
    description: "Integrate website monitoring into your workflows with our comprehensive REST API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access for developers.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/api-webhooks",
  },
};

const APIWebhooks = () => {
  const features = [
    {
      title: "RESTful API",
      description: "Create, read, update and delete monitors over a plain REST API.",
      icon: <Code className="w-6 h-6 text-foreground" />
    },
    {
      title: "Webhook Integration",
      description: "Send real-time alerts to your systems via webhooks with JSON payloads and optional HMAC signatures.",
      icon: <Webhook className="w-6 h-6 text-foreground" />
    },
    {
      title: "Secure Authentication",
      description: "API keys with scopes for the REST API, and optional HMAC signatures to verify webhooks.",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "Real-Time Data",
      description: "Read live status, check history and statistics via the API.",
      icon: <Zap className="w-6 h-6 text-foreground" />
    },
    {
      title: "The Endpoints You Need",
      description: "Monitors, status, history, stats, email alerts, webhooks and SLA reports.",
      icon: <Database className="w-6 h-6 text-foreground" />
    },
    {
      title: "Custom Integrations",
      description: "Build custom dashboards, automate workflows, and integrate with your existing tools.",
      icon: <Settings className="w-6 h-6 text-foreground" />
    }
  ];

  const included = [
    {
      feature: "RESTful API access",
      exit1: true
    },
    {
      feature: "Webhook support",
      exit1: true
    },
    {
      feature: "Live status in the API",
      exit1: true
    },
    {
      feature: "Create, read, update and delete monitors",
      exit1: true
    },
    {
      feature: "API on the free plan",
      exit1: "1 key"
    },
    {
      feature: "Webhook signatures (HMAC-SHA256)",
      exit1: true
    },
    {
      feature: "OpenAPI file",
      exit1: "Read endpoints"
    }
  ];

  const faq = [
    {
      question: "What can I do with the API?",
      answer: "You can create, update and delete monitors, read live status, history and stats, set email alerts, add and remove webhooks, and read SLA reports. Status pages and SMS are set up in the app."
    },
    {
      question: "How do I authenticate API requests?",
      answer: "Send your API key in the X-Api-Key header with every request, over HTTPS. There is nothing to sign. You create keys in the app, and each key has scopes for what it may read, write or delete. You can also give a key an expiry and limit it to chosen checks or folders."
    },
    {
      question: "What's the difference between API and webhooks?",
      answer: "The API allows you to retrieve data and manage your monitoring setup programmatically. Webhooks send real-time notifications to your systems when monitoring events occur (downtime, recovery, SSL and domain expiry, and DNS changes on paid plans). API requests use an API key. Webhooks can carry an HMAC signature, so you can check that they came from us."
    },
    {
      question: "How do webhook signatures work?",
      answer: "When you set a signing secret on a webhook, each request carries an HMAC signature in the X-Exit1-Signature header. You can verify this signature using your webhook secret to ensure the notification is genuinely from exit1.dev and hasn't been tampered with during transmission."
    },
    {
      question: "What data is included in webhook payloads?",
      answer: "The event type and time, the check with its URL and status, and the status code, response time and error message."
    },
    {
      question: "Can I customize webhook payloads?",
      answer: "No, the payload is fixed. In the app you can add your own headers to a webhook, for authentication or routing."
    },
    {
      question: "What are the API rate limits?",
      answer: "Read limits depend on your plan. Per API key it is 5 requests per minute and 500 per day on Free, 20 and 2,000 on Indie, 30 and 3,000 on Nano, and 60 and 5,000 on Pro. Writes are tighter on every plan: 2 per minute and 100 per day per key. Agent sessions over MCP get a higher burst allowance because they are interactive. One endpoint can be called 1 time a minute on Free, 5 on Indie, 10 on Nano and 20 on Pro. History has its own daily quota. To poll live status, use /checks/status: 6 requests a minute on every plan."
    },
    {
      question: "Do you provide API documentation?",
      answer: "Yes. docs.exit1.dev/api-reference describes every endpoint, with examples in cURL, JavaScript and Python. There is also an OpenAPI file for the read endpoints at docs.exit1.dev/openapi.yaml, which you can load in tools like Postman."
    }
  ];

  const technicalDetails = {
    architecture: "RESTful API built on Firebase Functions with automatic scaling. Webhook delivery system with retry logic and timeout handling. API requests authenticate with an API key, and webhooks can be signed with HMAC-SHA256. All endpoints follow REST conventions.",
    performance: "Webhooks go out within seconds of a confirmed event, with a 10 second timeout. Deliveries that fail are queued and retried for about 24 hours, with growing pauses. If your endpoint answers 401, 403, 404 or 410, we stop that webhook and email you. Save it again in the app to restart it.",
    api: "RESTful API with API key authentication (X-Api-Key header), for monitors, status, history, stats, alerts and SLA reports. Rate limits depend on the plan: from 5 requests/minute and 500/day per API key on Free to 60/minute and 5,000/day on Pro. Each endpoint has its own lower limit too. Every endpoint is described at docs.exit1.dev/api-reference."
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
      title: "Smart Alerting",
      description: "Configure webhooks, email alerts, and custom notification rules to stay informed about issues.",
      href: "/alerting",
      icon: <Bell className="w-6 h-6 text-foreground" />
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
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "Website Monitoring API & Webhooks",
          description: "Integrate website monitoring into your workflows with our comprehensive REST API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access for developers.",
          url: "https://exit1.dev/api-webhooks",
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
          category: "API Integration",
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
        title="API & Webhooks That Integrate Seamlessly"
        subtitle="REST API, webhooks, secure authentication"
        description="Integrate monitoring into your workflows with our comprehensive API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. API access is on every plan, Free too."
        features={features}
        ctaText="Explore API"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Website Monitoring API & Webhooks - REST API Integration | exit1.dev"
        seoDescription="Integrate website monitoring into your workflows with our comprehensive REST API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access for developers."
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default APIWebhooks;
