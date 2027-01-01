import React from 'react';
import { Metadata } from 'next';
import { SegmentPage } from '@/components/SegmentPage';
import Link from 'next/link';
import { MoveBlock } from '@/components/MoveBlock';
import { PageSection, SectionContent } from '@/components/PageLayout';
import { Button } from '@/components/ui/button';
import {
  FileText,
  Globe,
  Users,
  FolderTree,
  Bell,
  Shield,
  Link2,
  BarChart3,
  Clock,
} from 'lucide-react';

const title = "Uptime Monitoring for Web Agencies";
const description = "Email every care-plan client a monthly report with your logo, and give them a status page on their own domain. 1,000 monitors on Pro for $24/month, 7-day free trial.";

export const metadata: Metadata = {
  title,
  description,
  keywords: "uptime monitoring for agencies, web agency monitoring, care plan reporting, client uptime report, website maintenance plan report, client status page, SLA report for clients, agency uptime monitor",
  openGraph: {
    title: `${title} | exit1.dev`,
    description,
    type: "website",
    url: "https://exit1.dev/agencies",
  },
  twitter: {
    title: `${title} | exit1.dev`,
    description,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/agencies",
  },
};

// Sample values for the sketch of the client report mail. 13 minutes down in a
// 30-day month is 99.96% online (the report cuts, it does not round), so keep the
// numbers in step if you change one.
const sampleStats = [
  { label: "Online", value: "99.96%" },
  { label: "Downtime", value: "13 min" },
  { label: "Average response", value: "412 ms" },
];

const sampleOutages = [
  { when: "6 Nov, 02:14 to 02:23", duration: "9 min" },
  { when: "19 Nov, 14:05 to 14:09", duration: "4 min" },
];

const sampleExpiry = [
  { label: "SSL certificate", value: "expires 14 Feb 2027" },
  { label: "Domain", value: "expires 3 Sep 2027" },
];

const clientReportPoints = [
  {
    label: "Your name on it",
    detail: "Your logo, your color and your company name. A small footer says it was sent on your behalf via exit1.dev.",
  },
  {
    label: "A note from you",
    detail: "Add a personal note for the month, up to 1,000 characters. Tell the client what you updated or fixed.",
  },
  {
    label: "Replies go to you",
    detail: "Set a reply-to address, and the client's answer lands in your inbox.",
  },
  {
    label: "It sends itself",
    detail: "Pick the client's monitors or folder, switch on the monthly email and add up to 10 recipients. The mail then goes out on the 1st of every month, in the time zone you choose.",
  },
];

const slaReportContents = [
  {
    label: "Availability vs target",
    detail: "The month's availability next to the target in the contract, for example 99.95% against 99.9%.",
  },
  {
    label: "Total downtime",
    detail: "Confirmed downtime for the month. Maintenance windows you planned are listed separately and do not count.",
  },
  {
    label: "Incident log",
    detail: "Each confirmed outage with its check, start time, end time and duration, in the report's time zone. The email lists up to 25, and the full log is in the app.",
  },
  {
    label: "Sent for you",
    detail: "Emailed on the 1st of every month to up to 10 recipients, with your branding.",
  },
];

export default function AgenciesPage() {
  return (
    <SegmentPage
      slug="agencies"
      eyebrow="For web agencies"
      title="Uptime monitoring that helps you sell the care plan"
      description="You probably already get an alert when a client site goes down. What clients rarely see is proof of the work. exit1 gives each client a status page on their own domain and a monthly report with your logo that goes out on its own."
      ctaText="Start monitoring client sites"
      problemTitle="Monitoring is not the hard part"
      problemIntro="For an agency with 20 or 200 client sites, the alert is solved. The care plan is what needs help."
      problems={[
        {
          title: "Clients do not see the work",
          description: "When nothing breaks, a care plan looks like a monthly charge for nothing. The client has no record of the outages you caught and fixed.",
        },
        {
          title: "Reports take an afternoon",
          description: "Pulling uptime numbers into a PDF for each client every month is manual work that nobody bills for, so it gets skipped.",
        },
        {
          title: "Status pages look borrowed",
          description: "A status page on someone else's domain does not feel like part of your service. Clients notice whose name is on it.",
        },
      ]}
      solutionTitle="What exit1 does for an agency"
      solutionIntro="Monitor every client site, then turn the results into something the client can see."
      solutions={[
        {
          title: "Monthly client reports",
          description: "Group each client's checks, and a plain report with your logo is emailed to them on the 1st. Is there an uptime promise in the contract? Send an SLA report instead. Up to 50 reports per account.",
          icon: <FileText className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Status pages on client domains",
          description: "Give each client a status page and serve it from status.clientsite.com. Two DNS records, and HTTPS is handled for you. 50 status pages and up to 10 custom domains on Pro.",
          icon: <Link2 className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Folders per client",
          description: "Put each client's checks in a folder. Point a report at the folder and checks you add later are picked up automatically.",
          icon: <FolderTree className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Your team in one account",
          description: "Invite up to 10 teammates as editors or viewers. Everyone signs in with their own login, and billing stays with you.",
          icon: <Users className="w-6 h-6 text-foreground" />,
        },
        {
          title: "SSL and domain expiry",
          description: "Every HTTPS check also watches the certificate. Domain expiry alerts catch the renewal a client forgot to pay for.",
          icon: <Shield className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Fewer false alarms",
          description: "A failed check is retried from a second region before anyone is alerted, so a network blip in one place does not wake you up.",
          icon: <Bell className="w-6 h-6 text-foreground" />,
        },
      ]}
      extra={
        <>
        <PageSection className="py-16">
          <SectionContent size="lg">
            <div className="rounded-2xl border border-primary/25 bg-primary/[0.07] p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex-1">
                <h2 className="text-xl sm:text-2xl font-bold mb-2">Which of your client sites fail today?</h2>
                <p className="text-foreground/70 leading-relaxed">
                  Paste your portfolio page and see. We tested 100 agencies in December 2026, and 28 had a site with a
                  real problem. Free, no signup.
                </p>
              </div>
              <Button asChild size="lg" className="rounded-full px-6 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90">
                <Link href="/tools/client-site-checker">Check my client sites</Link>
              </Button>
            </div>
            <p className="mt-6 text-foreground/70 leading-relaxed">
              Are your client sites on WordPress? See{" "}
              <Link href="/wordpress" className="text-foreground underline underline-offset-4 hover:text-primary transition-colors">
                how to know when one goes down, and what was updated just before
              </Link>
              .
            </p>
          </SectionContent>
        </PageSection>
        <PageSection id="client-report" className="py-16 scroll-mt-20">
          <SectionContent size="lg">
            <div className="text-center mb-12">
              <p className="text-sm text-foreground/50 uppercase tracking-wide font-medium mb-3">Client reports · Pro</p>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
                Show each client what they got this month
              </h2>
              <p className="text-lg text-foreground/70 max-w-2xl mx-auto">
                A short mail they can read in a minute. No target and no contract terms, just how their
                site did and what you did for it.
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-start">
              <figure>
                <div className="rounded-2xl border border-foreground/10 bg-card p-6 sm:p-8 shadow-lg shadow-foreground/5">
                  <p className="text-sm font-semibold text-primary">Your agency</p>
                  <p className="mt-4 text-xl font-semibold">Your client&apos;s website</p>
                  <p className="text-sm text-foreground/60">November 2026</p>
                  <p className="mt-5 rounded-lg bg-primary/[0.07] p-4 text-sm text-foreground/80 leading-relaxed">
                    Your note: this month we updated the plugins and fixed the contact form.
                  </p>
                  <dl className="mt-6 grid grid-cols-3 gap-4">
                    {sampleStats.map((stat) => (
                      <div key={stat.label} className="flex flex-col-reverse justify-end">
                        <dt className="text-xs text-foreground/60">{stat.label}</dt>
                        <dd className="text-lg sm:text-2xl font-bold tracking-tight">{stat.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-6 text-sm font-semibold">Outages</p>
                  <ul className="mt-2 divide-y divide-foreground/10 text-sm text-foreground/80">
                    {sampleOutages.map((outage) => (
                      <li key={outage.when} className="flex justify-between gap-4 py-2">
                        <span>{outage.when}</span>
                        <span>{outage.duration}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-6 text-sm font-semibold">Renewals</p>
                  <dl className="mt-2 divide-y divide-foreground/10 text-sm text-foreground/80">
                    {sampleExpiry.map((item) => (
                      <div key={item.label} className="flex justify-between gap-4 py-2">
                        <dt>{item.label}</dt>
                        <dd>{item.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-6 border-t border-foreground/10 pt-4 text-xs text-foreground/60">
                    Sent on behalf of Your agency via exit1.dev
                  </p>
                </div>
                <figcaption className="mt-3 text-center text-sm text-foreground/60">
                  A sketch with sample values. It shows what the mail holds, not the exact layout.
                </figcaption>
              </figure>
              <div>
                <dl className="space-y-6">
                  {clientReportPoints.map((item) => (
                    <div key={item.label}>
                      <dt className="text-lg font-semibold mb-1">{item.label}</dt>
                      <dd className="text-foreground/70 leading-relaxed">{item.detail}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-8 text-foreground/70 leading-relaxed">
                  Planned maintenance is not counted. Response time and expiry dates are shown where exit1
                  has them. Want to see one first? Sign up for free, open Client reports in the app and
                  click See an example.
                </p>
              </div>
            </div>
          </SectionContent>
        </PageSection>
        <PageSection id="sla-report" className="py-16 scroll-mt-20">
          <SectionContent size="lg">
            <div className="text-center mb-12">
              <p className="text-sm text-foreground/50 uppercase tracking-wide font-medium mb-3">SLA reports · Pro</p>
              <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
                Did you promise an uptime number?
              </h2>
              <p className="text-lg text-foreground/70 max-w-2xl mx-auto">
                Then send an SLA report instead. It answers one question: did you meet the target in the
                contract? It is built from confirmed outages only. Short blips that a second check did
                not confirm count as up.
              </p>
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {slaReportContents.map((item) => (
                <div key={item.label} className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6">
                  <dt className="text-lg font-semibold mb-2">{item.label}</dt>
                  <dd className="text-foreground/70 leading-relaxed">{item.detail}</dd>
                </div>
              ))}
            </dl>
          </SectionContent>
        </PageSection>
        <PageSection className="py-16">
          <SectionContent size="lg">
            <MoveBlock
              medium="segment_move"
              campaign="segment_agencies"
              title="Many client sites? Bring the whole list"
            />
          </SectionContent>
        </PageSection>
        </>
      }
      plan={{
        key: "pro",
        name: "Pro",
        price: "$24/month",
        summary: "Client reports, SLA reports, custom status page domains and team members are on Pro. One plan covers the whole client list.",
        highlights: [
          "1,000 monitors",
          "15-second check intervals",
          "Client and SLA reports, emailed monthly",
          "50 status pages, 10 on custom domains",
          "Up to 10 team members",
          "SMS alerts (50 / month)",
          "Domain expiry alerts",
          "3-year data retention",
        ],
      }}
      docs={[
        {
          title: "Client and SLA reports",
          description: "What each kind of report contains, how downtime is counted and how time zones work.",
          href: "https://docs.exit1.dev/analytics/sla-reports",
        },
        {
          title: "Custom status page domain",
          description: "Serve a status page from a client's subdomain, step by step.",
          href: "https://docs.exit1.dev/status-pages/custom-domain",
        },
        {
          title: "Status page branding",
          description: "Logo, colors and favicon for each client's page.",
          href: "https://docs.exit1.dev/status-pages/branding",
        },
        {
          title: "Team members",
          description: "Invite teammates, pick roles and switch between accounts.",
          href: "https://docs.exit1.dev/team",
        },
        {
          title: "Bulk operations",
          description: "Import client sites from a CSV file and edit many checks at once.",
          href: "https://docs.exit1.dev/monitoring/bulk-operations",
        },
        {
          title: "Maintenance mode",
          description: "Pause alerts during planned work so it stays out of the downtime numbers.",
          href: "https://docs.exit1.dev/monitoring/maintenance-mode",
        },
      ]}
      faq={[
        {
          question: "We already use another uptime monitor. Why switch?",
          answer: "If alerts are all you need, you may not have to. exit1 is built for the part after the alert: a monthly report per client that sends itself, and a status page on the client's own domain. Bulk import from a CSV file moves up to 500 checks a day.",
        },
        {
          question: "What does the client report include?",
          answer: "Percent online, total downtime, the outages with their times (up to 25), the average response time, and the expiry dates of the SSL certificate and the domain, where exit1 has them. If less than half of the month was measured, the mail says so and gives no online figure. You can add a personal note for the month. There is no target and no error budget, and planned maintenance is not counted.",
        },
        {
          question: "Should I send a client report or an SLA report?",
          answer: "Send a client report when the contract has no uptime target. It shows what the client got this month. Send an SLA report when you promised a number such as 99.9% and need to show that you met it. You can use both, up to 50 reports per account in total.",
        },
        {
          question: "Will the client see exit1 in the mail?",
          answer: "Yes, in the footer. The mail has your logo, color and company name, and the footer says it was sent on behalf of your company via exit1.dev.",
        },
        {
          question: "Is there a PDF or a link I can share?",
          answer: "No. The report is an email. Add up to 10 recipients, and each of them gets it on the 1st.",
        },
        {
          question: "What does the SLA report include?",
          answer: "Availability for the month against the target you set, total confirmed downtime, and an incident log with the start time, end time and duration of each outage. Planned maintenance is listed separately and does not count as downtime. Response times are in the client report, not in the SLA report.",
        },
        {
          question: "Who receives the report?",
          answer: "You choose up to 10 recipients per report, for example the client's contact and your account manager. Switch on the monthly email, and it goes out on the 1st of every month with your branding. Set a reply-to address if you want the client's replies to reach you.",
        },
        {
          question: "Can every client have a status page on their own domain?",
          answer: "Pro includes 50 status pages and up to 10 custom domains per account. Each custom domain is a subdomain such as status.clientsite.com. Clients beyond 10 still get their own status page on its exit1 address.",
        },
        {
          question: "How many client sites can I monitor?",
          answer: "Pro includes 1,000 monitors with checks as often as every 15 seconds. A typical client needs a few: the homepage, a checkout or contact form, and maybe an API.",
        },
        {
          question: "Can I try it before paying?",
          answer: "Yes. Pro starts with a 7-day free trial, and you can cancel before it ends without being charged. You can also stay on the Free plan with 50 monitors and no card.",
        },
      ]}
      relatedFeatures={[
        {
          title: "Status Pages",
          description: "Public status pages with uptime history, branding and custom domains.",
          href: "/status-pages",
          icon: <Globe className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Analytics & Reports",
          description: "Uptime trends and incident history for every check.",
          href: "/analytics",
          icon: <BarChart3 className="w-6 h-6 text-foreground" />,
        },
        {
          title: "Maintenance Mode",
          description: "Silence alerts during planned work on a client site.",
          href: "/maintenance-mode",
          icon: <Clock className="w-6 h-6 text-foreground" />,
        },
      ]}
    />
  );
}
