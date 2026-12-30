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
      description: "Comprehensive REST API with full CRUD operations for managing your monitoring setup.",
      icon: <Code className="w-6 h-6 text-foreground" />
    },
    {
      title: "Webhook Integration",
      description: "Send real-time alerts to your systems via webhooks with custom payloads and HMAC signatures.",
      icon: <Webhook className="w-6 h-6 text-foreground" />
    },
    {
      title: "Secure Authentication",
      description: "API keys with scopes for the REST API, and optional HMAC signatures to verify webhooks.",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "Real-Time Data",
      description: "Access live monitoring data, status updates, and performance metrics via API.",
      icon: <Zap className="w-6 h-6 text-foreground" />
    },
    {
      title: "Comprehensive Endpoints",
      description: "Manage monitors, retrieve logs, get analytics, and configure alerts programmatically.",
      icon: <Database className="w-6 h-6 text-foreground" />
    },
    {
      title: "Custom Integrations",
      description: "Build custom dashboards, automate workflows, and integrate with your existing tools.",
      icon: <Settings className="w-6 h-6 text-foreground" />
    }
  ];

  const comparisonTable = [
    {
      feature: "RESTful API access",
      exit1: true,
      competitors: "Limited or paid"
    },
    {
      feature: "Webhook support",
      exit1: true,
      competitors: "Basic only"
    },
    {
      feature: "Real-time data access",
      exit1: true,
      competitors: "Delayed data"
    },
    {
      feature: "Full CRUD operations",
      exit1: true,
      competitors: "Read-only"
    },
    {
      feature: "Comprehensive endpoints",
      exit1: true,
      competitors: "Limited endpoints"
    },
    {
      feature: "Free API access",
      exit1: true,
      competitors: "Paid tiers"
    },
    {
      feature: "Webhook signatures",
      exit1: true,
      competitors: false
    },
    {
      feature: "OpenAPI documentation",
      exit1: true,
      competitors: "Limited docs"
    },
    {
      feature: "No API rate limits",
      exit1: "Generous limits",
      competitors: "Strict limits"
    }
  ];

  const faq = [
    {
      question: "What can I do with the API?",
      answer: "Our REST API provides full programmatic access to all monitoring features. You can create, update, and delete monitors, retrieve real-time status and historical data, configure alerts and webhooks, export logs and analytics, and manage your entire monitoring setup programmatically."
    },
    {
      question: "How do I authenticate API requests?",
      answer: "Send your API key in the X-Api-Key header with every request, over HTTPS. There is nothing to sign. You create keys in the app, and each key has scopes for what it may read, write or delete. You can also give a key an expiry and limit it to chosen checks or folders."
    },
    {
      question: "What's the difference between API and webhooks?",
      answer: "The API allows you to retrieve data and manage your monitoring setup programmatically. Webhooks send real-time notifications to your systems when monitoring events occur (like downtime or recovery). API requests use an API key. Webhooks can carry an HMAC signature, so you can check that they came from us."
    },
    {
      question: "How do webhook signatures work?",
      answer: "When you set a signing secret on a webhook, each request carries an HMAC signature in the X-Exit1-Signature header. You can verify this signature using your webhook secret to ensure the notification is genuinely from exit1.dev and hasn't been tampered with during transmission."
    },
    {
      question: "What data is included in webhook payloads?",
      answer: "Webhook payloads include comprehensive information about the monitoring event: website details, status codes, response times, error messages, timestamp, and event type. This gives you all the context needed to handle the alert appropriately."
    },
    {
      question: "Can I customize webhook payloads?",
      answer: "While the core webhook structure is standardized for consistency, you can add custom headers to webhooks for authentication or routing purposes. The payload includes all relevant monitoring data to help you build robust integrations."
    },
    {
      question: "What are the API rate limits?",
      answer: "Read limits depend on your plan. Per API key it is 5 requests per minute and 500 per day on Free, 20 and 2,000 on Indie, 30 and 3,000 on Nano, and 60 and 5,000 on Pro. Writes are tighter on every plan: 2 per minute and 100 per day per key. Agent sessions over MCP get a higher burst allowance because they are interactive. The limits exist to stop runaway scripts, not normal polling."
    },
    {
      question: "Do you provide API documentation?",
      answer: "Yes, we provide comprehensive OpenAPI documentation with examples, authentication details, and endpoint descriptions. The documentation is interactive and allows you to test API calls directly from the browser to understand how everything works. Visit docs.exit1.dev/api-reference for the full API reference."
    }
  ];

  const technicalDetails = {
    architecture: "RESTful API built on Firebase Functions with automatic scaling. Webhook delivery system with retry logic and timeout handling. API requests authenticate with an API key, and webhooks can be signed with HMAC-SHA256. All endpoints follow REST conventions.",
    performance: "API responses typically complete in under 200ms. Webhook delivery happens within 2 seconds with automatic retries for failed deliveries. System handles thousands of concurrent API requests and webhook deliveries efficiently.",
    api: "RESTful API with API key authentication (X-Api-Key header), comprehensive endpoints for all monitoring features. Rate limits depend on the plan: from 5 requests/minute and 500/day per API key on Free to 60/minute and 5,000/day on Pro. Full OpenAPI documentation available at docs.exit1.dev/api-reference. Webhook delivery includes detailed payloads with signature verification."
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
      description: "Track uptime trends, response times, and performance metrics with detailed analytics and custom reports.",
      href: "/analytics",
      icon: <BarChart3 className="w-6 h-6 text-foreground" />
    },
    {
      title: "Comprehensive Logs",
      description: "View detailed monitoring history with advanced search, filtering, and export capabilities for debugging.",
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
      description: "Checks run from Frankfurt or Boston, and the other region confirms a failure before you are alerted.",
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
        description="Integrate monitoring into your workflows with our comprehensive API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access with generous limits."
        features={features}
        ctaText="Explore API"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Website Monitoring API & Webhooks - REST API Integration | exit1.dev"
        seoDescription="Integrate website monitoring into your workflows with our comprehensive REST API and webhooks. Get real-time data, manage monitors programmatically, and build custom integrations. Free API access for developers."
        comparisonTable={comparisonTable}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default APIWebhooks;
