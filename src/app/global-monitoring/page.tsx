import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { buildSignupUrl } from '@/lib/cta';
import { 
  Globe, 
  MapPin, 
  Activity, 
  Shield, 
  Zap,
  BarChart3,
  FileText,
  Bell,
  Shield as ShieldIcon,
  Code
} from 'lucide-react';

const TITLE = "Uptime Monitoring from Europe and the US";
const DESCRIPTION = "Checks run from Frankfurt, or from Boston on Nano and Pro. When one fails, the other region tests the same address before you are alerted. On every plan.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: "multi-location monitoring, uptime monitoring europe, uptime monitoring us, second region confirmation, false positive alerts, website monitoring frankfurt, website monitoring boston",
  openGraph: {
    title: `${TITLE} | exit1.dev`,
    description: DESCRIPTION,
    type: "website",
    url: "https://exit1.dev/global-monitoring",
  },
  twitter: {
    title: `${TITLE} | exit1.dev`,
    description: DESCRIPTION,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/global-monitoring",
  },
};

// Facts on this page mirror the app repo: check-region.ts (the two regions and
// which confirms which), checks.ts (the confirmation gate) and TIER_LIMITS in
// config.ts (regionChoice: Nano and Pro). Each check has one home region.
const GlobalMonitoring = () => {
  const features = [
    {
      title: "Two Check Regions",
      description: "Frankfurt in Germany and Boston in the US. Each check has one home region.",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "Second-Region Confirmation",
      description: "When a check fails, the other region tests the same address. If it gets through, the failure is ignored.",
      icon: <Shield className="w-6 h-6 text-foreground" />
    },
    {
      title: "Choose the Region",
      description: "Checks run from Frankfurt by default. On Nano and Pro you can choose Boston for any check.",
      icon: <MapPin className="w-6 h-6 text-foreground" />
    },
    {
      title: "Fewer False Alarms",
      description: "A network problem near one of our servers does not wake you up when your site is fine.",
      icon: <Zap className="w-6 h-6 text-foreground" />
    },
    {
      title: "Both Results in the Log",
      description: "The log shows which region ran the check and, after a failure, what the other region saw.",
      icon: <FileText className="w-6 h-6 text-foreground" />
    },
    {
      title: "Response Time From a Fixed Place",
      description: "A check always runs from the same region, so a change in response time means something changed.",
      icon: <Activity className="w-6 h-6 text-foreground" />
    }
  ];

  const faq = [
    {
      question: "Where do you monitor from?",
      answer: "From two places: Frankfurt in Germany and Boston in the US. Each check runs from one of them. We have no check location in Asia, South America, Africa or Australia."
    },
    {
      question: "Is my site checked from both regions all the time?",
      answer: "No. A check runs from its home region. The other region is only asked when a check fails, to confirm that the problem is real."
    },
    {
      question: "What happens when a check fails?",
      answer: "The other region tests the same address. If that test gets through, the failure is ignored. If it fails too, the failure counts towards an alert. If the other region cannot be reached, we do not let that hide a real outage, and the failure can still count."
    },
    {
      question: "Can I choose the region?",
      answer: "Yes, on Nano ($9/mo) and Pro ($24/mo). You set it per check, to Frankfurt or Boston. On Free and Indie, checks run from Frankfurt."
    },
    {
      question: "Is second-region confirmation a paid feature?",
      answer: "No. It is on by default for checks on every plan, including Free. Heartbeat checks are the exception, because there your server calls us and there is nothing to test from outside."
    },
    {
      question: "My service is only open to some countries. What should I do?",
      answer: "If you allow visitors by IP address, allow both regions. The addresses are in our docs. If your service answers differently in Europe and the US on purpose, you can switch off the confirmation for that check."
    },
    {
      question: "Can I compare response times across regions?",
      answer: "Not side by side. A check has one home region, so its response times are measured from there. If you need the same address measured from many countries at once, a tool with more locations is a better fit."
    }
  ];

  const technicalDetails = {
    architecture: "Dedicated servers in Frankfurt and Boston run the checks. Each check belongs to one of them, and each server can ask the other to test an address again after a failure.",
    performance: "The second test only runs after a failure, so it adds nothing to a healthy check. Checks run as often as every 15 seconds on Pro.",
    api: "The REST API returns the home region of a check, whether the other region was asked, and what it saw. You sign in with an API key. Limits go from 5 requests a minute and 500 a day per key on Free to 60 a minute and 5,000 a day on Pro."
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
      title: "API Integration",
      description: "Bring your monitoring data into your own tools with our comprehensive REST API.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: TITLE,
          description: DESCRIPTION,
          url: "https://exit1.dev/global-monitoring",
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
          category: "Uptime Monitoring",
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
        title="Monitoring From Europe and the US"
        subtitle="Two check regions, and each confirms the other"
        description="Your checks run from Frankfurt, or from Boston on Nano and Pro. When one fails, the other region tests the same address before you are alerted."
        features={features}
        ctaText="Start Monitoring"
        ctaHref={buildSignupUrl({ campaign: "feature_global_monitoring", medium: "feature_hero" })}
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default GlobalMonitoring;
