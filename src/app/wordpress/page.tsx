import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Check, Minus } from 'lucide-react';
import { MonitorForm } from '@/components/MonitorForm';
import { MoveBlock } from '@/components/MoveBlock';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import StructuredData from '@/components/StructuredData';
import { Button } from '@/components/ui/button';
import { WORDPRESS_PLUGIN_URL } from '@/lib/wordpressPlugin';

const title = 'WordPress Uptime Monitor for Client Sites';
const description = WORDPRESS_PLUGIN_URL
  ? 'Know when your WordPress site goes down, and what was updated just before. Checked from outside, so the alert comes even when WordPress is down.'
  : 'Get a mail when your WordPress site goes down. It is checked from outside, without a plugin. A plugin that shows what was updated just before is coming.';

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
 * Pictures of plugin version 1.0.0 with made-up example data, taken at double size.
 * Version 1.1.0 has its own menu and another look: take new ones before release.
 * Browsers keep them for 30 days, so give a changed picture a new file name.
 */
const SCREENSHOTS: Record<'failedChecks' | 'jobs' | 'dashboard', Screenshot> = {
  failedChecks: {
    src: '/wordpress/failed-checks.png',
    alt: 'Table from an early version of the plugin. The first failed check was on December 29 at 1:45 am. The site worked again by 2:15 am. A plugin called Example Shop was updated from 4.1.0 to 4.2.0 four minutes before. A second failure, on December 25, has no update or other change on record. A note below says that a change close to a failed check is no proof, and that a single failed check may not have raised an alert.',
    width: 1830,
    height: 444,
  },
  jobs: {
    src: '/wordpress/jobs-watch.png',
    alt: 'The WordPress jobs section on the settings page of the plugin. It says that no job is late right now, that exit1 watches the jobs, and that the last report was 12 minutes ago. Below it says that turning this off pauses the monitor in exit1, which then mails you "Check disabled", and there is a button to turn off the jobs watch.',
    width: 1860,
    height: 670,
  },
  dashboard: {
    src: '/wordpress/dashboard-status.png',
    alt: 'The exit1 Uptime box on the WordPress dashboard. It shows the address www.example.com, the status Online, a response time of 1,245 ms and the day the certificate ends.',
    width: 922,
    height: 601,
  },
};

const failureColumns = [
  {
    title: 'First failed check',
    text: 'The time exit1 first saw the site fail. The site may have broken a little earlier, up to one check interval before.',
  },
  {
    title: 'Changed just before',
    text: 'Each update, install or theme switch, and each plugin turned on or off, shortly before that, and how many minutes before. An update shows the old and the new version. It looks back at least one hour.',
  },
  {
    title: 'Working again',
    text: 'Shown as "By" and a time. exit1 keeps only about one good check an hour, so the site worked again at that time or earlier. It is not the exact length of the downtime.',
  },
];

const nowSteps = [
  {
    title: 'Add the client site now',
    text: 'Type the address in the box at the top and make a free account. Write it as in WordPress under Settings, General, Site Address: with and without www are two addresses. exit1 then opens the site every 5 minutes. Nothing has to be installed on the site.',
  },
  {
    title: 'Choose who gets the mail',
    text: 'Check in exit1 that email alerts are on, and that they go to the person who can fix the site.',
  },
  WORDPRESS_PLUGIN_URL
    ? {
        title: 'Add the plugin',
        text: 'Install it from the WordPress plugin directory, paste an API key from exit1 and press "Monitor this site". When you make the key, Read is always on. Tick Write as well. The plugin uses the monitor you already have for exactly the same address. If others are administrators on the site too, read about client sites below first.',
      }
    : {
        title: 'Add the plugin when it is out',
        text: 'You paste an API key from exit1 and press "Monitor this site". When you make the key, Read is always on. Tick Write as well. The plugin uses the monitor you already have for exactly the same address, so adding the site now is no wasted work. If others are administrators on the site too, read about client sites below first.',
      },
];

const sees = [
  'The site does not answer, or shows an error page such as "critical error"',
  'The server or the database is down',
  'The domain name stops working',
  'The SSL certificate is broken, or runs out soon',
  'Plugin, theme and WordPress updates, by hand or automatic, with the version before and after',
  'Plugins turned on or off, new installs, and a switch of theme',
];

const doesNotSee = [
  'What the cause was. The list shows what changed close to a failed check. That is a place to start, not proof',
  'A broken layout, form or checkout on a page that still opens',
  'Changes from before the plugin was active, deleted plugins and themes, and files changed over SFTP or by your host',
  'The list while you are locked out of WordPress. The alert still comes, and you read the list when you can log in again',
];

const faq = [
  {
    question: 'Can I install the plugin today?',
    answer: WORDPRESS_PLUGIN_URL
      ? 'Yes. It is free in the WordPress plugin directory. You also need an exit1 account. The Free plan is enough for sites where you are the only administrator.'
      : 'Not yet. It is coming to the WordPress plugin directory, and WordPress has to approve it first. You can add your sites to exit1 now. The checks and alerts work without the plugin.',
  },
  {
    question: 'What does it cost?',
    answer:
      'The plugin is free. It needs an exit1 account, and the Free plan has 50 monitors with a check every 5 minutes. A site uses one monitor. Watching its WordPress jobs is optional and uses one more. Paid plans check more often and have more monitors.',
  },
  {
    question: 'How fast do I hear about it?',
    answer:
      'On the Free plan exit1 checks about every 5 minutes, so it can see downtime about 5 minutes late. It then tests again, and the second region tests too, before it sends a mail. That usually takes a minute or two more. The mail comes from exit1. The plugin itself sends no downtime alerts.',
  },
  {
    question: 'Does it say which update broke my site?',
    answer:
      'No tool can promise that from the times alone. It shows what changed shortly before the first failed check. If one plugin was updated two minutes earlier, you know where to look first.',
  },
  {
    question: 'I look after many client sites. Can I put it on all of them?',
    answer:
      'On a paid plan, up to the number of keys it has. Never put a key for your whole account on a client site. Every administrator there can get hold of it. Make one key for each client. First add the site of the client in exit1, in a folder for that client. If it is there already, move it into that folder. The folder comes first, because a key can only be limited to a folder that has a monitor in it. Then make a key with Write ticked, limited to that folder, and paste it on the client site. With that key, someone can still change the monitors in that folder, add new ones there, and see your plan and how many monitors you have in total. They cannot see the monitors of your other clients.',
  },
  {
    question: 'How many client keys can I make?',
    answer:
      'Indie has 3 keys, Nano 10 and Pro 100. With one key for each client, that is also how many clients can have the plugin. Free has 1 key. On the Free plan, use the plugin only on sites where you are the only administrator. You can watch all other client sites from exit1 itself, on every plan. That needs no plugin and no key.',
  },
  {
    question: 'What must the API key be allowed to do?',
    answer:
      'Read and Write. Read is always on, so tick Write. It needs Delete only if you want to delete the monitor for WordPress jobs from inside the plugin. Without Delete, you can still turn the jobs watch off there, and delete its monitor in exit1.',
  },
  {
    question: 'What does the plugin send to exit1?',
    answer:
      'Nothing before you press a button. Every request to the exit1 API carries your API key. When you press "Monitor this site", the plugin first looks for the address among your monitors. If it is not there, it sends the address and the title of the site. After that, it asks exit1 for news when an administrator opens a page in WordPress: the status, and on the dashboard and its own page also the failed checks and whether email alerts are on. While its own page is open, it asks about once a minute. Site Health asks once a week by itself. If you turn on the uptime badge for visitors, the site asks for the number once a day. If you turn on the jobs watch, it sends the address of the site to make a second monitor, and then one report every hour. If you turn it off, disconnect or deactivate the plugin, it asks exit1 to pause that monitor. If you turn it on again, it asks exit1 to resume it and sends one report at once. As with any web request, exit1 also sees the IP address of the server. The list of updates is never sent anywhere. It stays on the site, and nothing is sent about your visitors.',
  },
  {
    question: 'What does the plugin keep on the site?',
    answer:
      'The API key, the last answers from exit1 and the list of updates. The key is in the database, or in wp-config.php if you put it there yourself. "Disconnect" removes the key from the database. If the jobs watch is on and exit1 can not pause its monitor right then, the plugin stays connected and asks you to try again later. If you used the jobs watch, the id of its monitor and its secret report address stay, so that you can turn it on again. Deleting the plugin removes all it stored, but not a key you put in wp-config.php. Your monitors stay in exit1 until you delete them there.',
  },
];

const inlineLink =
  'text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors';
const card = 'rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6';

/** Half the pixel size, so the text is as large as in WordPress. Wide pictures scroll sideways on a phone. */
function ScreenshotFigure({ shot }: { shot: Screenshot }) {
  const { src, alt, width, height } = shot;
  const isWide = width > 1200;
  return (
    <figure className="mt-8" style={{ maxWidth: width / 2 }}>
      <div
        className="overflow-x-auto rounded-2xl border border-foreground/10"
        {...(isWide && { tabIndex: 0, role: 'group', 'aria-label': 'Screenshot, scrolls sideways on a small screen' })}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={isWide ? '(min-width: 1024px) 930px, 720px' : '461px'}
          className={isWide ? 'h-auto w-full min-w-[720px]' : 'h-auto w-full'}
        />
      </div>
      <figcaption className="mt-3 text-sm text-foreground/60">
        An early version of the plugin with example data, not a real site. The plugin looks different now.
      </figcaption>
    </figure>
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
            fails. {WORDPRESS_PLUGIN_URL ? 'Our WordPress plugin shows' : 'Our WordPress plugin is not out yet. It shows'}{' '}
            what was updated just before.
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
              WordPress can update plugins while you sleep, and it shows you no list of what changed
              and when. The plugin keeps that list from the day you turn it on. On its own page in
              WordPress you see when the site failed in the last 7 days, each time with three things:
            </p>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {failureColumns.map((column) => (
                <li key={column.title} className={card}>
                  <h3 className="text-lg font-semibold mb-2">{column.title}</h3>
                  <p className="text-foreground/70 leading-relaxed">{column.text}</p>
                </li>
              ))}
            </ul>
            <ScreenshotFigure shot={SCREENSHOTS.failedChecks} />
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Not every failed check sends an alert. A single one can be a short hiccup, and exit1 only
              sends an alert when it is sure that the site is down.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              The same page has a chart of response times with your changes in it, and compares the
              day before and the day after each change.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              The list shows what happened close together. It does not say that an update was the
              cause. It stays on the site and is never sent anywhere. Do you need to find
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
              do the checks. exit1 opens the site from its own server in Frankfurt, or in Boston if
              you choose that on Nano or Pro. When a check fails, the other city tests the site too. Then the mail comes from exit1, not
              from your site. The plugin itself sends no downtime alerts.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              In WordPress, administrators get a small box on the dashboard. It shows the last known
              status, the response time and the day the SSL certificate ends. It asks exit1 for news
              at most every 15 minutes. The status is also in the top bar, for administrators only, and
              you can turn that off.
            </p>
            <ScreenshotFigure shot={SCREENSHOTS.dashboard} />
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
              late. With one more button, the site reports to exit1 every hour, and exit1 alerts you
              when the reports stop.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              This alert is slow on purpose. WordPress only starts its jobs when someone visits, so
              a quiet site can be silent for hours without a fault. exit1 waits for a full day of
              silence, so the alert comes more than a day after the last report. It works like our{' '}
              <a href="https://docs.exit1.dev/monitoring/heartbeats" className={inlineLink}>
                heartbeat checks
              </a>
              , which are still in preview, and uses one extra monitor.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              Look at the settings page a few minutes after you turn it on. If it still waits for
              the first report, the jobs do not run. On the Free plan, turning it on right after you
              add the site can mean waiting up to a minute first, because a key can only make a few
              requests a minute.
            </p>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              When you turn the watch off or deactivate the plugin, it pauses that monitor, so you get
              no false alarm. If email alerts are on, exit1 then mails you &quot;Check disabled&quot;.
            </p>
            <ScreenshotFigure shot={SCREENSHOTS.jobs} />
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
            <MoveBlock
              medium="wordpress_move"
              campaign={CAMPAIGN}
              title="Many client sites? Bring the whole list"
              className="mt-10"
            />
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
