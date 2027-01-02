import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import {
  Clock,
  Database,
  Eye,
  FileText,
  Globe,
  Trash2
} from 'lucide-react';

const metaTitle = "Data Privacy: What We Store and Where";
const metaDescription =
  "What exit1.dev stores about you, where it is stored and how to get it deleted. Monitors and settings are in Europe, check history is in the United States.";

export const metadata: Metadata = {
  title: metaTitle,
  description: metaDescription,
  alternates: { canonical: "https://exit1.dev/data-privacy" },
  openGraph: {
    title: `${metaTitle} | exit1.dev`,
    description: metaDescription,
  },
  twitter: {
    title: `${metaTitle} | exit1.dev`,
    description: metaDescription,
  },
};

const DataPrivacy = () => {
  const features = [
    {
      title: "Where It Is Stored",
      description: "Your monitors and settings are stored in Europe. Your check history is stored in the United States.",
      icon: <Database className="w-6 h-6 text-foreground" />
    },
    {
      title: "How Long We Keep It",
      description: "Check history is kept for 60 days on Free, 90 days on Indie, 1 year on Nano and 3 years on Pro, then deleted automatically. Daily uptime totals are kept for up to 3 years.",
      icon: <Clock className="w-6 h-6 text-foreground" />
    },
    {
      title: "Not for Sale",
      description: "We do not sell your personal data. The companies that process it for us are listed in our privacy policy.",
      icon: <FileText className="w-6 h-6 text-foreground" />
    },
    {
      title: "Nothing Added to Your Site",
      description: "Checks run from our servers. They add no script and no cookie to the sites you monitor.",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "Tracking We Use",
      description: "This website and our app use Google Analytics and Microsoft Clarity. The website also uses the Meta Pixel.",
      icon: <Eye className="w-6 h-6 text-foreground" />
    },
    {
      title: "Deleting Your Data",
      description: "Delete your account on your Profile page. Monitors and settings go at once, check history within 30 days. Write to connect@exit1.dev if you want a copy first.",
      icon: <Trash2 className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <ProductPage
      title="Your Data, in Plain Words"
      subtitle="What we store, where, and for how long"
      description="To monitor your sites we need your email, your alert contacts and the addresses you want watched. Here is what happens to them. The full list is in our privacy policy."
      features={features}
      featuresTitle="What Happens to Your Data"
      featuresIntro="Where it is kept, who handles it, and when it goes"
      ctaText="Start Monitoring"
      ctaHref="https://app.exit1.dev/"
    />
  );
};

export default DataPrivacy;
