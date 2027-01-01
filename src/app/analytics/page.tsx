import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { 
  BarChart3, 
  TrendingUp, 
  Activity, 
  Clock, 
  Download, 
  Eye,
  Globe,
  FileText,
  Bell,
  Shield,
  Code
} from 'lucide-react';

export const metadata: Metadata = {
  title: "Website Monitoring Analytics & Performance Reports",
  description: "Comprehensive website monitoring analytics with detailed reports, performance insights, and historical data. Track uptime, response times, and performance trends. Free analytics for developers.",
  keywords: "website analytics, monitoring analytics, uptime reports, performance metrics, response time tracking, free analytics, monitoring reports, website performance",
  openGraph: {
    title: "Website Monitoring Analytics & Performance Reports | exit1.dev",
    description: "Comprehensive website monitoring analytics with detailed reports, performance insights, and historical data. Free analytics for developers.",
    type: "website",
    url: "https://exit1.dev/analytics",
  },
  twitter: {
    title: "Website Monitoring Analytics & Performance Reports | exit1.dev",
    description: "Comprehensive website monitoring analytics with detailed reports, performance insights, and historical data. Free analytics for developers.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/analytics",
  },
};

const Analytics = () => {
  const features = [
    {
      title: "Dashboards That Matter",
      description: "Cut the fluff: real metrics on uptime, speed, errors. No vanity stats.",
      icon: <BarChart3 className="w-6 h-6 text-foreground" />
    },
    {
      title: "Trends You Can Use",
      description: "Spot patterns before they bite. Historical data that actually helps fix issues.",
      icon: <TrendingUp className="w-6 h-6 text-foreground" />
    },
    {
      title: "Live Numbers",
      description: "Response times, uptime now, not yesterday's news.",
      icon: <Activity className="w-6 h-6 text-foreground" />
    },
    {
      title: "Data That Lasts",
      description: "60 days of history on Free, up to 3 years on Pro.",
      icon: <Clock className="w-6 h-6 text-foreground" />
    },
    {
      title: "Export Everything",
      description: "JSON from the API on every plan, bulk CSV on Pro. Own it, don't rent it.",
      icon: <Download className="w-6 h-6 text-foreground" />
    },
    {
      title: "Reports You Build",
      description: "Custom views for what you care about. No preset nonsense.",
      icon: <Eye className="w-6 h-6 text-foreground" />
    }
  ];

  const comparisonTable = [
    {
      feature: "Historical data",
      exit1: "60 days free, up to 3 years",
      competitors: "30-90 days"
    },
    {
      feature: "Real-time analytics",
      exit1: true,
      competitors: "Delayed updates"
    },
    {
      feature: "Custom report builder",
      exit1: true,
      competitors: "Limited templates"
    },
    {
      feature: "Export all data",
      exit1: "API on every plan, bulk CSV on Pro",
      competitors: "Limited exports"
    },
    {
      feature: "Performance insights",
      exit1: true,
      competitors: "Basic metrics only"
    },
    {
      feature: "Trend analysis",
      exit1: true,
      competitors: "Limited"
    },
    {
      feature: "Multi-site aggregation",
      exit1: true,
      competitors: "Paid feature"
    },
    {
      feature: "API access to analytics",
      exit1: true,
      competitors: "Paid only"
    },
    {
      feature: "Free tier analytics",
      exit1: "All dashboards and the API",
      competitors: "Limited metrics"
    },
    {
      feature: "Retention on the free plan",
      exit1: "60 days",
      competitors: false
    }
  ];

  const faq = [
    {
      question: "What metrics do you track in analytics?",
      answer: "We track uptime percentage, response times (average, min, max), incident counts, total downtime, Mean Time Between Incidents (MTBI), and Overall Reliability Score (ORS). All metrics are calculated in real-time. History is kept for 60 days on Free and up to three years on Pro."
    },
    {
      question: "How accurate are your analytics compared to Google Analytics?",
      answer: "Our analytics focus on infrastructure monitoring, not user behavior. We track server-side metrics like uptime and response times, while Google Analytics tracks user interactions. Both are valuable but serve different purposes. Our data is more accurate for monitoring website availability and performance."
    },
    {
      question: "Can I export my analytics data?",
      answer: "Yes. Pull it through the REST API on any plan. The API rate limits rise with the plan. Pro adds a bulk CSV export of all your checks, with up to 90 days of history."
    },
    {
      question: "How far back does your historical data go?",
      answer: "Retention runs 60 days on Free, 90 days on Indie, a year on Nano, and three years on Pro. Pro is long enough to compare this quarter against the same quarter two years ago and to keep an SLA record that outlives the contract it covers."
    },
    {
      question: "Do you provide custom reports?",
      answer: "Yes, you can build custom reports focusing on the metrics that matter to you. Filter by time periods, specific websites, or performance thresholds. Create dashboards that show exactly what you need without the clutter of irrelevant metrics."
    },
    {
      question: "How do you calculate uptime percentage?",
      answer: "Uptime is calculated as (successful checks / total checks) × 100 for any given time period. We perform real HTTP requests, not just ping tests, so our uptime calculations reflect actual website availability to users."
    },
    {
      question: "What's the difference between your analytics and other monitoring tools?",
      answer: "Unlike generic analytics tools, we focus specifically on infrastructure monitoring: real-time data, retention measured in months and years rather than days, and developer-friendly features. We don't track user behavior - we track whether your services are working and how fast they respond."
    },
    {
      question: "Can I integrate analytics with other tools?",
      answer: "Yes, our REST API allows you to integrate analytics data with other tools and dashboards. You can also set up webhooks to receive real-time analytics updates in your own systems."
    }
  ];

  const technicalDetails = {
    architecture: "Real-time analytics powered by BigQuery for durable storage and fast queries. Live updates flow instantly while BigQuery processes historical analysis and complex aggregations.",
    performance: "Analytics queries return results in under 500ms even for years of data. Real-time dashboards update instantly with new monitoring data. Aggregated metrics are pre-calculated for optimal performance.",
    api: "Analytics API provides programmatic access to all metrics, trends, and reports. RESTful endpoints with API key authentication (X-Api-Key header). Rate limits depend on the plan: from 5 requests/minute and 500/day per API key on Free to 60/minute and 5,000/day on Pro. Full OpenAPI documentation available."
  };

  const relatedFeatures = [
    {
      title: "Live Checks",
      description: "Streamed probes paint in your browser the moment they finish. Drag-to-zoom chart and per-stage DNS / Connect / TLS / TTFB phases.",
      href: "/live-checks",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "Comprehensive Logs",
      description: "View detailed monitoring history with advanced search, filtering, and export capabilities.",
      href: "/logs",
      icon: <FileText className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Alerting",
      description: "Configure webhooks, email alerts, and custom notification rules for monitoring events.",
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
      description: "Checks run from Frankfurt, or from Boston on Nano and Pro. The other region confirms a failure before you are alerted.",
      href: "/global-monitoring",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "API Integration",
      description: "Integrate monitoring and analytics into your workflows with our comprehensive REST API.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "Website Monitoring Analytics",
          description: "Comprehensive website monitoring analytics with detailed reports, performance insights, and historical data. Free analytics for developers.",
          url: "https://exit1.dev/analytics",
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
          category: "Website Analytics",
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
        title="Analytics That Cut Through Noise"
        subtitle="Real insights, no fluff metrics"
        description="Most analytics drown you in data. Ours shows what breaks your site, and why. Track trends, spot issues, fix faster. Included on every plan, Free among them."
        features={features}
        ctaText="See Your Real Stats"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Website Monitoring Analytics & Performance Reports | exit1.dev"
        seoDescription="Comprehensive website monitoring analytics with detailed reports, performance insights, and historical data. Free analytics for developers."
        comparisonTable={comparisonTable}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default Analytics;
