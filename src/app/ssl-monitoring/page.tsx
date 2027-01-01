import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { PageSection, SectionContent } from '@/components/PageLayout';
import { Button } from '@/components/ui/button';
import { buildSignupUrl } from '@/lib/cta';
import { 
  Shield, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  Download, 
  Eye,
  Globe,
  BarChart3,
  FileText,
  Bell,
  Code
} from 'lucide-react';

const TITLE = "SSL Certificate Expiry Monitoring: Free Email Alerts";
const DESCRIPTION =
  "Get an email 30, 14, 7, 3 and 1 day before an SSL certificate expires, and when it becomes invalid. Free for 50 sites, no credit card, on for every HTTPS check.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "https://exit1.dev/ssl-monitoring",
  },
  twitter: {
    title: TITLE,
    description: DESCRIPTION,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/ssl-monitoring",
  },
};

// Every claim here is checked against docs.exit1.dev/monitoring/ssl-monitoring.
const features = [
  {
    title: "Five reminders, not one",
    description: "An alert at 30, 14, 7, 3 and 1 day before expiry. They stop when you renew.",
    icon: <Clock className="w-6 h-6 text-foreground" />
  },
  {
    title: "On for every HTTPS check",
    description: "Add a site and its certificate is watched too. There is nothing extra to set up or pay for.",
    icon: <Shield className="w-6 h-6 text-foreground" />
  },
  {
    title: "Invalid certificates",
    description: "An expired certificate, a broken chain or a wrong domain takes the check down, and you get a down alert. An expired one also sends an SSL error alert.",
    icon: <AlertTriangle className="w-6 h-6 text-foreground" />
  },
  {
    title: "Alerts where you read them",
    description: "Email on every plan, plus webhooks for Slack, Discord, Microsoft Teams or your own endpoint. Free has one webhook. SMS and WhatsApp on Pro.",
    icon: <Bell className="w-6 h-6 text-foreground" />
  },
  {
    title: "The details at hand",
    description: "Issuer, domain, start date and end date for each certificate, next to the uptime of the site.",
    icon: <Eye className="w-6 h-6 text-foreground" />
  },
  {
    title: "Self-signed on purpose?",
    description: "Turn on Ignore SSL errors for that check. It stays up as long as the server answers.",
    icon: <CheckCircle className="w-6 h-6 text-foreground" />
  }
];

const faq = [
  {
    question: "How do I monitor SSL certificate expiration for free?",
    answer: "Create a free exit1.dev account, add the https address of each site and turn on email alerts. The certificate is watched from the first check. The free plan covers 50 monitors and needs no credit card."
  },
  {
    question: "When do I get an SSL expiry alert?",
    answer: "At 30, 14, 7, 3 and 1 day before the certificate expires. If it then expires, the check goes down and you also get a separate SSL error alert. Renewing the certificate stops the reminders."
  },
  {
    question: "Do I get an alert for a broken chain or a wrong domain?",
    answer: "Yes, as a down alert. The secure connection fails, just as it does in a browser, so the check goes down. The separate SSL alerts are about the dates only. If you turn on Ignore SSL errors for a check, you get neither."
  },
  {
    question: "My certificate renews by itself. Why watch it?",
    answer: "Automatic renewal fails quietly: a moved DNS record, a blocked challenge, or a new certificate that the web server never loaded. A monitor looks at the certificate your visitors really get, so it catches all three."
  },
  {
    question: "Does Let's Encrypt still send expiry emails?",
    answer: "No. Let's Encrypt ended its expiration emails on 4 June 2025. If you relied on them, nothing warns you now unless you have set up something else."
  },
  {
    question: "Can it watch an internal server?",
    answer: "Only if the address can be reached from the internet. Our checks come from Frankfurt and Boston. For servers behind a firewall, a small script on the inside is the better choice."
  },
  {
    question: "Can I check one certificate right now?",
    answer: "Yes, without an account. The free SSL checker at exit1.dev/tools/ssl-checker shows the expiry date, issuer and chain of any public site."
  }
];

const validityLimits = [
  { from: "15 March 2026", days: 200 },
  { from: "15 March 2027", days: 100 },
  { from: "15 March 2029", days: 47 },
];

const setupSteps = [
  "Create a free account. No credit card.",
  "Add the https address of each site, or paste a whole list with Bulk Import.",
  "Open Emails, add your address and press Test Email. SSL warnings and errors are on from the start.",
];

const signupUrl = (medium: string) =>
  buildSignupUrl({ campaign: "feature_ssl_monitoring", medium });

/** The two things a visitor needs first: why now, and how to start. */
function WhyAndHow() {
  return (
    <PageSection id="how-to-start" className="py-16 scroll-mt-20">
      <SectionContent size="lg">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold mb-4 tracking-tight">
              Certificates now expire more often
            </h2>
            <p className="text-foreground/70 leading-relaxed mb-6">
              The longest a public certificate may live is being cut in steps. A
              date you checked once a year comes round every few months, and a
              renewal that fails has less time to be noticed.
            </p>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-foreground/15">
                  <th scope="col" className="py-2 pr-4 font-semibold">Issued from</th>
                  <th scope="col" className="py-2 font-semibold">Longest lifetime</th>
                </tr>
              </thead>
              <tbody>
                {validityLimits.map((row) => (
                  <tr key={row.from} className="border-b border-foreground/10">
                    <td className="py-2 pr-4">{row.from}</td>
                    <td className="py-2">{row.days} days</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-sm text-foreground/60 mt-4 leading-relaxed">
              Let&apos;s Encrypt goes from 90 to 64 days by default on 10 February
              2027. Sources:{" "}
              <a className="underline underline-offset-2" href="https://www.digicert.com/blog/tls-certificate-lifetimes-will-officially-reduce-to-47-days">DigiCert</a>{" "}
              and{" "}
              <a className="underline underline-offset-2" href="https://letsencrypt.org/2025/12/02/from-90-to-45">Let&apos;s Encrypt</a>.
            </p>
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold mb-4 tracking-tight">
              Start in three steps
            </h2>
            <ol className="list-decimal pl-5 space-y-3 text-foreground/70 leading-relaxed mb-8">
              {setupSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Button
              asChild
              size="lg"
              className="rounded-full px-8 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90"
            >
              <a href={signupUrl("feature_steps")}>Watch my certificates free</a>
            </Button>
            <p className="text-sm text-foreground/60 mt-6 leading-relaxed">
              Prefer a script, or want to compare the options? Read{" "}
              <Link className="underline underline-offset-2" href="/blog/free-ssl-certificate-monitoring">
                four free ways to monitor SSL expiry
              </Link>
              . Just one site to look at? Use the{" "}
              <Link className="underline underline-offset-2" href="/tools/ssl-checker">
                SSL checker
              </Link>
              .
            </p>
          </div>
        </div>
      </SectionContent>
    </PageSection>
  );
}

const SSLMonitoring = () => {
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
      description: "Every failure and status change, plus an hourly sample, with search and filters.",
      href: "/logs",
      icon: <FileText className="w-6 h-6 text-foreground" />
    },
    {
      title: "Smart Alerting",
      description: "Email, Slack, Discord, Teams and webhook alerts when a site goes down, and when it is back.",
      href: "/alerting",
      icon: <Bell className="w-6 h-6 text-foreground" />
    },
    {
      title: "US & EU Monitoring",
      description: "Checks run from Frankfurt or Boston, and the other region confirms a failure before you are alerted.",
      href: "/global-monitoring",
      icon: <Globe className="w-6 h-6 text-foreground" />
    },
    {
      title: "API Integration",
      description: "Create checks and read their status and certificate data over the REST API, on every plan.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />
    }
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "SSL Certificate Monitoring",
          description: "Reads the SSL certificate of every HTTPS check. Alerts 30, 14, 7, 3 and 1 day before it expires, and when it has expired. Free for 50 sites.",
          url: "https://exit1.dev/ssl-monitoring",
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
          category: "SSL Monitoring",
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
        title="SSL Certificate Expiry Monitoring"
        subtitle="Know weeks before a certificate runs out."
        description="exit1.dev reads the certificate your visitors get and emails you 30, 14, 7, 3 and 1 day before it expires. Free for 50 sites."
        features={features}
        ctaText="Watch my certificates free"
        ctaHref={signupUrl("feature_hero")}
        heroExtra={<WhyAndHow />}
        faq={faq}
        relatedFeatures={relatedFeatures}
      />
    </>
  );
};

export default SSLMonitoring;
