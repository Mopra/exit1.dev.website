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
      description: "See each check as it runs on its live page, on every plan.",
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
      title: "Reports by Period",
      description: "Pick a period of up to 90 days: uptime, outages and downtime. Pro adds SLA and client reports across many checks.",
      icon: <Eye className="w-6 h-6 text-foreground" />
    }
  ];

  const included = [
    {
      feature: "Historical data",
      exit1: "60 days free, up to 3 years"
    },
    {
      feature: "Live results on every plan",
      exit1: true
    },
    {
      feature: "Export all data",
      exit1: "API on every plan, bulk CSV on Pro"
    },
    {
      feature: "Reports across many checks",
      exit1: "SLA and client reports on Pro"
    },
    {
      feature: "History and statistics in the API",
      exit1: true
    },
    {
      feature: "On the free plan",
      exit1: "Reports and the API"
    },
    {
      feature: "Longest report period",
      exit1: "90 days at a time"
    }
  ];

  const faq = [
    {
      question: "What metrics do you track in analytics?",
      answer: "Reports show uptime percentage, outages and total downtime. Response time is shown on each check's live page and in the logs, and the API gives the average, lowest and highest. History is kept for 60 days on Free and up to three years on Pro."
    },
    {
      question: "How accurate are your analytics compared to Google Analytics?",
      answer: "Our analytics focus on infrastructure monitoring, not user behavior. We track server-side metrics like uptime and response times, while Google Analytics tracks user interactions. Both are valuable but serve different purposes. For the question whether your site is up, ours is the right one to ask."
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
      answer: "Reports have a fixed layout. You choose the check and the period, up to 90 days at a time. Pro adds SLA reports and client reports that cover many checks or folders, with a monthly email. If you want your own dashboard, the API has the data."
    },
    {
      question: "How do you calculate uptime percentage?",
      answer: "Uptime is the time your site was up divided by the time we measured. Maintenance and time without data are left out. Website checks are real HTTP requests, not just pings."
    },
    {
      question: "What's the difference between your analytics and general analytics tools?",
      answer: "Unlike generic analytics tools, we focus on infrastructure monitoring: live data, 60 days to three years of history, and an API on every plan. We don't measure what your visitors do. We measure whether your services are working and how fast they respond."
    },
    {
      question: "Can I integrate analytics with other tools?",
      answer: "Yes, our REST API allows you to integrate analytics data with other tools and dashboards. You can also set up webhooks to get down, recovery, SSL and domain events in your own systems, and DNS changes on paid plans."
    }
  ];

  const technicalDetails = {
    architecture: "Check history is stored in BigQuery. Live results come straight from our check servers in Frankfurt and Boston.",
    performance: "Reports load in a few seconds. Daily figures are calculated ahead of time, so a long period does not mean a long wait.",
    api: "The API gives check history and statistics on every plan, and SLA reports on Pro. RESTful endpoints with API key authentication (X-Api-Key header). Rate limits depend on the plan: from 5 requests/minute and 500/day per API key on Free to 60/minute and 5,000/day on Pro. Each endpoint has its own lower limit too. Every endpoint is described at docs.exit1.dev/api-reference."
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
      description: "Every failure and status change, plus an hourly sample, with error search, filters and export.",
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
        description="Most analytics drown you in data. Ours shows when your site broke, for how long, and what error we got. Track trends, spot issues, fix faster. Included on every plan, Free among them."
        features={features}
        ctaText="See Your Real Stats"
        ctaHref="https://app.exit1.dev/"
        seoTitle="Website Monitoring Analytics & Performance Reports | exit1.dev"
        seoDescription="Comprehensive website monitoring analytics with detailed reports, performance insights, and historical data. Free analytics for developers."
        included={included}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default Analytics;
