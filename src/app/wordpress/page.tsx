import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Check, Minus } from 'lucide-react';
import { MonitorForm } from '@/components/MonitorForm';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import StructuredData from '@/components/StructuredData';
import { Button } from '@/components/ui/button';
import { WORDPRESS_PLUGIN_URL } from '@/lib/wordpressPlugin';

const title = 'WordPress Uptime Monitor for Client Sites';
const description =
  'Know when your WordPress site goes down, and what was updated just before. Checked from outside, so the alert comes even when WordPress is down.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://exit1.dev/wordpress' },
  openGraph: {
    title: `${title} | exit1.dev`,
    description,
    type: 'website',
    url: 'https://exit1.dev/wordpress',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | exit1.dev`,
    description,
  },
};

const CAMPAIGN = 'wordpress';

type Screenshot = { src: string; alt: string; width: number; height: number };

/**
 * SCREENSHOTS: three places, all empty until there are real pictures of the
 * finished plugin. An empty place prints nothing. To fill one, put the file in
 * public/wordpress/ and write { src: '/wordpress/failed-checks.png', alt, width, height }.
 */
const SCREENSHOTS: Record<'failedChecks' | 'jobs' | 'dashboard', Screenshot | null> = {
  // 1. Settings page: "Failed checks and what changed just before", with a real failure in it.
  failedChecks: null,
  // 2. Settings page: "WordPress jobs", with the watch turned on.
  jobs: null,
  // 3. WordPress dashboard: the exit1 Uptime widget with a status.
  dashboard: null,
};

const failureColumns = [
  {
    title: 'First failed check',
    text: 'The time exit1 first saw the site fail. The site may have broken a little earlier, up to one check interval before.',
  },
  {
    title: 'Changed just before',
    text: 'Each update, install, activation or theme switch shortly before that, with the old and new version and how many minutes before it happened.',
  },
  {
    title: 'Working again',
    text: 'The time by which a check went through again. It is not an exact length of the downtime.',
  },
];

const nowSteps = [
  {
    title: 'Add the client site now',
    text: 'Type the address in the box at the top and make a free account. exit1 then opens the site every 5 minutes. Nothing has to be installed on the site.',
  },
  {
    title: 'Choose who gets the mail',
    text: 'Check in exit1 that email alerts are on, and that they go to the person who can fix the site.',
  },
  WORDPRESS_PLUGIN_URL
    ? {
        title: 'Add the plugin',
        text: 'Install it from the WordPress plugin directory, paste an API key from exit1 and press "Monitor this site". It finds the monitor you already have for the same address.',
      }
    : {
        title: 'Add the plugin when it is out',
        text: 'You paste an API key from exit1 and press "Monitor this site". It finds the monitor you already have for the same address, so adding the site now is no wasted work.',
      },
];

const sees = [
  'The site does not answer, or shows an error page such as "critical error"',
  'The server or the database is down',
  'The domain stops pointing to the site',
  'The SSL certificate is broken, or runs out soon',
  'Plugin, theme and WordPress updates, by hand or automatic, with the version before and after',
  'Plugins turned on or off, new installs, and a switch of theme',
];

const doesNotSee = [
  'What the cause was. The list shows what changed close to a failed check. That is a place to start, not proof',
  'A broken layout, form or checkout on a page that still opens',
  'Changes from before the plugin was active, and files changed over SFTP or by your host',
  'The list while you are locked out of WordPress. The alert still comes, and you read the list when you can log in again',
];

const faq = [
  {
    question: 'Can I install the plugin today?',
    answer: WORDPRESS_PLUGIN_URL
      ? 'Yes. It is free in the WordPress plugin directory. You also need an exit1 account, and the Free plan is enough.'
      : 'Not yet. It is coming to the WordPress plugin directory, and WordPress has to approve it first. You can add your sites to exit1 now. The checks and alerts work without the plugin.',
  },
  {
    question: 'What does it cost?',
    answer:
      'The plugin is free. It needs an exit1 account, and the Free plan has 50 monitors with a check every 5 minutes. A site uses one monitor. Watching its WordPress jobs uses one more. Paid plans check more often and have more monitors.',
  },
  {
    question: 'How fast do I hear about it?',
    answer:
      'On the Free plan exit1 checks every 5 minutes, so it can see downtime up to 5 minutes late. It then tests again, and the second region tests too, before it sends a mail. That takes a few minutes more.',
  },
  {
    question: 'Does it say which update broke my site?',
    answer:
      'No tool can promise that from the times alone. It shows what changed shortly before the first failed check. If one plugin was updated two minutes earlier, you know where to look first.',
  },
  {
    question: 'I look after many client sites. Can I put it on all of them?',
    answer:
      'We are still testing how the plugin does with many client sites on one account, so we make no promise about that yet. The checks themselves are made for many sites: you can add all your client sites in exit1 without a plugin.',
  },
  {
    question: 'What does the plugin send to exit1?',
    answer:
      'Your API key, the address of the site and the site title when you press the button. After that, when an admin opens the dashboard or the settings page, it asks for the status, the failed checks and whether email alerts are on. If you turn on the jobs watch, it also reports every hour that jobs run. The list of updates is never sent. It stays on the site.',
  },
];

const inlineLink =
  'text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors';
const card = 'rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6';

function ScreenshotPlace({ shot }: { shot: Screenshot | null }) {
  if (!shot) return null;
  return (
    <Image
      {...shot}
      sizes="(min-width: 1024px) 896px, 100vw"
      className="mt-8 h-auto w-full rounded-2xl border border-foreground/10"
    />
  );
}

export default function WordPressPage() {
  return (
    <PageShell>
      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />
      <PageContainer>
        <PageHero size="lg">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground/50">
            For people who look after WordPress sites
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight tracking-tight">
            Know when your WordPress site goes down, and what was updated just before
          </h1>
          <p className="text-lg sm:text-xl text-foreground/70 leading-relaxed max-w-2xl mb-8">
            A client calls: the site is down. You have not touched it for weeks. Did something
            update itself last night? exit1 checks the site from outside and mails you when it
            fails. Our WordPress plugin shows what was updated just before.
          </p>
          <div className="max-w-xl">
            <MonitorForm
              campaign={CAMPAIGN}
              medium="wordpress_hero"
              submitLabel="Watch this site free"
              helperText={null}
            />
          </div>
          <p className="mt-4 text-base text-foreground/60">
            Free for up to 50 sites, checked every 5 minutes. No card.
          </p>
          {WORDPRESS_PLUGIN_URL ? (
            <Button asChild variant="outline" size="lg" className="mt-6 rounded-full px-6 font-semibold border-foreground/20">
              <a href={WORDPRESS_PLUGIN_URL} target="_blank" rel="noopener noreferrer">
                Get the plugin on wordpress.org
              </a>
            </Button>
          ) : (
            <p className="mt-6 text-base text-foreground/70 max-w-2xl">
              <strong className="text-foreground">The plugin is coming to the WordPress plugin directory.</strong>{' '}
              The checks and alerts work today, without it.
            </p>
          )}
        </PageHero>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">
              What changed just before it went down
            </h2>
            <p className="text-foreground/70 leading-relaxed mb-6 max-w-3xl">
              WordPress updates plugins while you sleep, and it shows you no list of what changed
              and when. The plugin keeps that list. On its settings page you see the failed checks
              of the last 7 days, each with three things:
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {failureColumns.map((column) => (
                <li key={column.title} className={card}>
                  <h3 className="text-lg font-semibold mb-2">{column.title}</h3>
                  <p className="text-foreground/70 leading-relaxed">{column.text}</p>
                </li>
              ))}
            </ul>
            {/* SCREENSHOT 1 */}
            <ScreenshotPlace shot={SCREENSHOTS.failedChecks} />
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              The list of updates stays on the site. It is never sent to exit1. Do you need to find
              an update right now, without a plugin?{' '}
              <Link href="/blog/which-plugin-update-broke-my-wordpress-site" className={inlineLink}>
                Here is how to find out which update broke a site
              </Link>
              .
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">
              The alert comes when WordPress is down
            </h2>
            <p className="text-foreground/70 leading-relaxed max-w-3xl">
              A plugin that checks a site from inside stops when WordPress stops. So ours does not
              do the checks. exit1 opens the site from its own servers in Frankfurt or Boston. When
              a check fails, the other city tests the site too. Then the mail comes from exit1, not
              from your site.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              In WordPress, a small box on the dashboard shows the last known status, the response
              time and the day the SSL certificate ends.
            </p>
            {/* SCREENSHOT 3 */}
            <ScreenshotPlace shot={SCREENSHOTS.dashboard} />
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">
              The jobs nobody sees: WP-Cron
            </h2>
            <p className="text-foreground/70 leading-relaxed max-w-3xl">
              WordPress runs scheduled posts, automatic updates and many plugin tasks in the
              background. When that stops, the site still looks fine. The plugin shows jobs that are
              late. With one more button, the site reports to exit1 every hour, and you get an alert
              when the reports stop.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              This alert is slow on purpose. WordPress only starts its jobs when someone visits, so
              a quiet site can be silent for hours without a fault. exit1 waits for a full day of
              silence, and the alert can take up to 53 hours. It works like our{' '}
              <a href="https://docs.exit1.dev/monitoring/heartbeats" className={inlineLink}>
                heartbeat checks
              </a>{' '}
              and uses one monitor.
            </p>
            {/* SCREENSHOT 2 */}
            <ScreenshotPlace shot={SCREENSHOTS.jobs} />
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Start with one client site</h2>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {nowSteps.map((step, i) => (
                <li key={step.title} className={card}>
                  <h3 className="text-lg font-semibold mb-2">
                    {i + 1}. {step.title}
                  </h3>
                  <p className="text-foreground/70 leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Do you want to know how your client sites do today? The free{' '}
              <Link href="/tools/client-site-checker" className={inlineLink}>
                client site checker
              </Link>{' '}
              opens up to 30 of them at once. No account needed.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={card}>
                <h2 className="text-xl font-semibold mb-4">What exit1 and the plugin see</h2>
                <ul className="space-y-3 text-foreground/70">
                  {sees.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={card}>
                <h2 className="text-xl font-semibold mb-4">What they do not show</h2>
                <ul className="space-y-3 text-foreground/70">
                  {doesNotSee.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Minus className="w-5 h-5 text-foreground/40 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Questions</h2>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {faq.map((item) => (
                <div key={item.question} className={card}>
                  <dt className="text-lg font-semibold mb-2">{item.question}</dt>
                  <dd className="text-foreground/70 leading-relaxed">{item.answer}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              See{' '}
              <Link href="/pricing" className={inlineLink}>
                all plans
              </Link>
              , or read what exit1 does{' '}
              <Link href="/agencies" className={inlineLink}>
                for web agencies
              </Link>
              : a status page and a monthly report for each client. Is something about your sites
              special? Write to{' '}
              <a href="mailto:connect@exit1.dev" className={inlineLink}>
                connect@exit1.dev
              </a>
              . I&apos;m Morten, I make exit1.dev, and I answer myself.
            </p>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
}
