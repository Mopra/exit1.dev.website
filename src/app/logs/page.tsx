import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { 
  FileText, 
  Download, 
  Search, 
  Filter, 
  Database, 
  Zap,
  Globe,
  BarChart3,
  Bell,
  Shield,
  Code
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Website Monitoring Logs & History - Comprehensive Logging",
  description: "Detailed monitoring logs with error search, filters, and exports. Track your website performance history with comprehensive logging and analytics. Free logging for developers.",
  keywords: "monitoring logs, website logs, uptime history, monitoring history, log search, log filtering, log export, free logging, monitoring data",
  openGraph: {
    title: "Website Monitoring Logs & History - Comprehensive Logging | exit1.dev",
    description: "Detailed monitoring logs with error search, filters, and exports. Track your website performance history with comprehensive logging and analytics. Free logging for developers.",
    type: "website",
    url: "https://exit1.dev/logs",
  },
  twitter: {
    title: "Website Monitoring Logs & History - Comprehensive Logging | exit1.dev",
    description: "Detailed monitoring logs with error search, filters, and exports. Track your website performance history with comprehensive logging and analytics. Free logging for developers.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/logs",
  },
};

const Logs = () => {
  const features = [
    {
      title: "Comprehensive History",
      description: "Every failure and status change is logged, plus one sample an hour while a check is up.",
      icon: <Database className="w-6 h-6 text-foreground" />
    },
    {
      title: "Error Search",
      description: "Search the error messages of a check to find the event you are after.",
      icon: <Search className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Filtering",
      description: "Filter by check, status and time to focus on what matters.",
      icon: <Filter className="w-6 h-6 text-foreground" />
    },
    {
      title: "Easy Export",
      description: "Save up to 10,000 filtered rows as CSV or Excel, or pull them from the API. Pro adds bulk CSV.",
      icon: <Download className="w-6 h-6 text-foreground" />
    },
    {
      title: "Live View Next Door",
      description: "Watch results arrive on the live page of a check. Logs hold the record: press Refresh for the latest.",
      icon: <Zap className="w-6 h-6 text-foreground" />
    },
    {
      title: "Detailed Records",
      description: "Complete logs with status, latency, errors, and performance metrics.",
      icon: <FileText className="w-6 h-6 text-foreground" />
    }
  ];

  const included = [
    {
      feature: "Log retention",
      exit1: "60 days free, up to 3 years"
    },
    {
      feature: "Error search and filters",
      exit1: true
    },
    {
      feature: "Export",
      exit1: "CSV or Excel up to 10,000 rows, JSON API, bulk CSV on Pro"
    },
    {
      feature: "Response time and timing per stage",
      exit1: true
    },
    {
      feature: "API access to logs",
      exit1: true
    },
    {
      feature: "On the free plan",
      exit1: "Everything except bulk CSV and comments"
    }
  ];

  const faq = [
    {
      question: "How long do you keep my monitoring logs?",
      answer: "60 days on the Free plan, 90 days on Indie, a year on Nano, and three years on Pro."
    },
    {
      question: "What information is included in each log entry?",
      answer: "Each log entry includes timestamp, website/API URL, HTTP status code, response time, error details (if any), DNS, connect, TLS and first byte timing, and the server's IP and location. We log every failure and status change, and about one sample an hour while the check is up."
    },
    {
      question: "Can I search and filter my logs?",
      answer: "Yes. Pick a check, then search its error messages, filter by status, and choose a period: 1h, 24h, 7d, 30d, 60d, 90d, 1y or your own dates, as far back as your plan keeps."
    },
    {
      question: "How do I export my logs?",
      answer: "Pick a website, a time range and filters, then press Export Logs. You get every row that matches, up to 10,000, as CSV or Excel, with the region that ran the check and what the second region saw. It is on every plan. Is there more? Pick a shorter period, or use the REST API, also on every plan. Pro adds a bulk CSV export of all your checks, with up to 90 days of history."
    },
    {
      question: "Are logs updated in real-time?",
      answer: "The Logs page loads the latest entries when you open it or press Refresh. It does not stream. To watch checks as they happen, open the check's live page."
    },
    {
      question: "Can I view logs for specific time periods?",
      answer: "Yes. Use the presets (1h, 24h, 7d, 30d, 60d, 90d, 1y) or pick your own dates in the calendar, as far back as your plan keeps logs."
    },
    {
      question: "Do you store sensitive data in logs?",
      answer: "Logs hold the URL, status, status code, response time, error, server IP and location, and timing. If a content rule fails, we also save the start of the response so you can see why. Request headers and bodies you set up are stored with the check, not in the logs. Do not point a check at a page that shows personal data."
    },
    {
      question: "How do logs help with debugging?",
      answer: "Logs show you exactly when issues occurred, how long they lasted, and what the specific problems were. You can see where a response got slow, spot patterns in failures, and compare times between services."
    }
  ];

  const technicalDetails = {
    architecture: "Logs are stored in BigQuery for as long as your plan keeps them. Search and filters run on the full period you choose.",
    performance: "The page shows 25 rows at a time, and Export Logs saves up to 10,000. The bulk export on Pro holds up to 500,000 rows in one file.",
    api: "The API gives the history of each check, with filters for status and time. RESTful endpoints with API key authentication (X-Api-Key header). Rate limits depend on the plan: from 5 requests/minute and 500/day per API key on Free to 60/minute and 5,000/day on Pro. Each endpoint has its own lower limit too. Results come in pages."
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
      title: "Smart Alerting",
      description: "Configure webhooks, email alerts, and custom notification rules to stay informed about issues.",
      href: "/alerting",
      icon: <Bell className="w-6 h-6 text-foreground" />
    },
    {
      title: "SSL Monitoring",
      description: "Alerts before an SSL certificate expires, and when it has expired. On for every HTTPS check.",
      href: "/ssl-monitoring",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "US & EU Monitoring",
      description: "Checks run from Frankfurt or Boston, and the other region confirms a failure before you are alerted.",
      href: "/global-monitoring",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "API Integration",
      description: "Integrate monitoring and logs into your workflows with our comprehensive REST API.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "Website Monitoring Logs",
          description: "Detailed monitoring logs with error search, filters, and exports. Track your website performance history with comprehensive logging and analytics. Free logging for developers.",
          url: "https://exit1.dev/logs",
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
          category: "Website Logging",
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
        title="Logs That Tell the Full Story"
        subtitle="Comprehensive history, smart search"
        description="See every failure and status change with its details, search the errors, and export what you need. Included on the free plan."
        features={features}
        ctaText="View Your Logs"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Website Monitoring Logs & History - Comprehensive Logging | exit1.dev"
        seoDescription="Detailed monitoring logs with error search, filters, and exports. Track your website performance history with comprehensive logging and analytics. Free logging for developers."
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default Logs;
