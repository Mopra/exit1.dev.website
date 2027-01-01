import React from 'react';
import { Metadata } from 'next';
import { CardContent } from '@/components/ui/card';
import { InsetCard } from '@/components/InsetCard';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What exit1.dev collects about you, where it is stored, which companies process it, and when it is deleted.",
  alternates: { canonical: "https://exit1.dev/privacy" },
  openGraph: {
    title: "Privacy Policy | exit1.dev",
    description: "What exit1.dev collects about you, where it is stored, which companies process it, and when it is deleted.",
  },
  twitter: {
    title: "Privacy Policy | exit1.dev",
    description: "What exit1.dev collects about you, where it is stored, which companies process it, and when it is deleted.",
  },
};

/** Set by hand, and only when the text below changes. */
const LAST_UPDATED = "January 2, 2027";

/** Every company that handles personal data for us, and what for. Keep in step with the app's policy. */
const PROCESSORS: { name: string; purpose: string }[] = [
  { name: "Google Cloud and Firebase", purpose: "our databases, and the servers the app runs on" },
  { name: "Hostinger", purpose: "the servers in Frankfurt and Boston that run your checks and send alerts" },
  { name: "Clerk", purpose: "sign-in, accounts and plans" },
  { name: "Stripe", purpose: "card payments, through Clerk. We never see or store your card number" },
  { name: "Day3", purpose: "sending our emails, and our contact list. Pradsgaard Labs also makes Day3" },
  { name: "Resend", purpose: "backup for sending emails, and a copy of the contact list" },
  { name: "Twilio and Meta (WhatsApp)", purpose: "SMS and WhatsApp alerts, only if you turn them on" },
  { name: "ipwho.is", purpose: "finding where a monitored server is. It gets that server's IP address, not yours" },
  { name: "Vercel", purpose: "hosting of this website, and measuring how fast it loads" },
  { name: "Cloudflare", purpose: "status pages on your own domain" },
  { name: "Google Analytics, Microsoft Clarity and Meta", purpose: "see Cookies and Tracking below" },
];

const Privacy = () => {
  return (
    <PageShell>
      <main>
        <PageContainer>
          <PageHero size="lg" contentClassName="text-center">
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xl sm:text-2xl text-foreground/70">
              Last updated: {LAST_UPDATED}
            </p>
          </PageHero>

          <PageSection className="py-16">
            <SectionContent size="md">
              <div className="prose prose-lg max-w-none">
                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Introduction</h2>
                    <p className="text-foreground/70 mb-4">
                      exit1.dev is made by Pradsgaard Labs EMV in Denmark (CVR DK46156153), and we are responsible for the personal data described here. This policy explains what we collect, what we use it for, who handles it for us, and when it is deleted. It covers this website and the app at app.exit1.dev.
                    </p>
                    <p className="text-foreground/70">
                      By using our service, you agree to the collection and use of information in accordance with this policy.
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Information We Collect</h2>
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">Personal Information</h3>
                        <p className="text-foreground/70">
                          When you create an account, we store your name and email address, and your answers to the questions we ask at sign-up. If you add them, we also store the phone numbers, email addresses and chat or push accounts your alerts go to, and the email addresses of teammates and report recipients. If you follow a service on one of our live status pages, we store the email address you enter.
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">Monitoring Data</h3>
                        <p className="text-foreground/70">
                          We store the addresses you monitor and the results: response times, status codes, error messages, certificate and domain details, and details about the server that answered. If a content rule fails, we keep a short sample of the response so you can see why. Custom headers and request bodies you add are stored with the monitor settings.
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">Usage Data</h3>
                        <p className="text-foreground/70">
                          We collect information about how you use the website and the app: the pages you open, what you click, your device and browser, and the page or campaign that first brought you here. See Cookies and Tracking below. When someone opens a page that shows one of our status badges, we store their IP address, browser and the page it was on.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">How We Use Your Information</h2>
                    <div className="space-y-4">
                      <p className="text-foreground/70">
                        We use the collected information for the following purposes:
                      </p>
                      <ul className="list-disc list-inside space-y-2 text-foreground/70">
                        <li>To provide and maintain our website monitoring service</li>
                        <li>To send you alerts and notifications about your monitored websites</li>
                        <li>To process your payments</li>
                        <li>To improve our service, develop new features, and see which ads and pages bring people here</li>
                        <li>To write to you about your account, and about trials, features and plans. To stop the mails about trials, features and plans, reply “stop” or write to connect@exit1.dev</li>
                        <li>To ensure the security and integrity of our service</li>
                      </ul>
                    </div>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">SMS Text Messaging</h2>
                    <p className="text-foreground/70 mb-4">
                      If you opt in to SMS alerts by adding your phone number on the SMS Settings page in our app
                      (app.exit1.dev/sms), we send you automated text messages related to your website monitoring
                      configuration, such as site down/up notifications, SSL certificate warnings, and domain expiry alerts.
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-foreground/70">
                      <li><strong>Opt-in:</strong> SMS alerts are strictly opt-in. You receive messages only after you add your phone number and enable SMS notifications for your own checks.</li>
                      <li><strong>Frequency:</strong> Message frequency varies based on your alert configuration and the status of your monitored sites, and is subject to hourly and monthly limits.</li>
                      <li><strong>Costs:</strong> Message and data rates may apply.</li>
                      <li><strong>Opt-out:</strong> Reply STOP to any message to unsubscribe at any time. You can also remove your phone number or disable SMS alerts in your account settings.</li>
                      <li><strong>Help:</strong> Reply HELP to any message, or contact us at connect@exit1.dev.</li>
                      <li><strong>No sharing:</strong> No mobile information will be shared with third parties or affiliates for marketing or promotional purposes.</li>
                    </ul>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Data Security</h2>
                    <p className="text-foreground/70 mb-4">
                      Your data is sent over encrypted connections (HTTPS), and our databases are encrypted at rest by Google Cloud.
                    </p>
                    <p className="text-foreground/70">
                      No system is perfectly safe. If you find a security problem, please write to connect@exit1.dev.
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Where Your Data Is Stored</h2>
                    <p className="text-foreground/70 mb-4">
                      Your account data, monitor settings, alert contacts and status pages are stored in Europe, in Google Firestore. Sign-in, billing and company details are held by Clerk.
                    </p>
                    <p className="text-foreground/70 mb-4">
                      Your check history, daily uptime totals, sign-up answers and status badge views are stored in the United States, in Google BigQuery.
                    </p>
                    <p className="text-foreground/70">
                      Checks run from two servers, one in Frankfurt (Germany) and one in Boston (United States).
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">How Long We Keep It</h2>
                    <p className="text-foreground/70 mb-4">
                      We keep your account data for as long as you have an account. Check history is kept for as long as your plan says: 60 days on Free, 90 days on Indie, 1 year on Nano and 3 years on Pro. After that it is deleted automatically every night. If you move to a smaller plan, history older than that plan keeps is deleted too.
                    </p>
                    <p className="text-foreground/70">
                      Daily uptime totals for each monitor are kept for up to 3 years on every plan. They hold no page content and no error text. Status badge views are kept for 90 days.
                    </p>
                    <p className="text-foreground/70 mb-4">
                      You can delete your account on your Profile page in the app, or write to connect@exit1.dev. Your sign-in, account data, monitors, alert settings, status pages and contact details in our mail tools are then deleted at once. Check history and the other data in BigQuery are deleted within 30 days.
                    </p>
                    <p className="text-foreground/70 mb-4">
                      We keep receipts and payment records, mails you wrote to us, and a list of addresses that bounced, complained or opted out, so we do not mail them again. Data already sent to Google Analytics, Microsoft Clarity and Meta is not deleted by this.
                    </p>
                    <p className="text-foreground/70">
                      If you delete a single monitor, its history stays until your plan&apos;s limit is reached. Write to connect@exit1.dev if you want it gone sooner.
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Data Sharing</h2>
                    <p className="text-foreground/70 mb-4">
                      We do not sell your personal information. We share it with the companies that help us run the service:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-foreground/70 mb-4">
                      {PROCESSORS.map((p) => (
                        <li key={p.name}><strong>{p.name}:</strong> {p.purpose}</li>
                      ))}
                    </ul>
                    <p className="text-foreground/70 mb-4">
                      If you connect Slack, Discord, Microsoft Teams, Telegram, Pushover, PagerDuty or another alert channel, we send your alerts there.
                    </p>
                    <p className="text-foreground/70">
                      We also share information when the law requires it, to protect our rights, or to stop fraud and security threats.
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Your Rights</h2>
                    <p className="text-foreground/70 mb-4">
                      You have the following rights regarding your personal information:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-foreground/70">
                      <li>Access your personal data</li>
                      <li>Correct inaccurate information</li>
                      <li>Request deletion of your data</li>
                      <li>Object to processing of your data</li>
                      <li>Get a copy of your data to take elsewhere</li>
                    </ul>
                    <p className="text-foreground/70 mt-4">
                      Write to connect@exit1.dev to use any of them. You can also complain to your data protection authority. In Denmark that is Datatilsynet.
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Cookies and Tracking</h2>
                    <p className="text-foreground/70 mb-4">
                      Tracking is on for every visitor, and there is no setting on our sites to turn it off. This is what runs:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-foreground/70 mb-4">
                      <li><strong>Google Analytics</strong> counts visits and clicks, on this website and in the app. Our server also tells it about a first payment, with your account id.</li>
                      <li><strong>Microsoft Clarity</strong> records how pages are used, such as clicks and scrolling, on this website and in the app.</li>
                      <li><strong>Meta Pixel</strong> tells Meta (Facebook and Instagram) which pages were visited, so we can measure our ads. It runs on this website only, not in the app.</li>
                      <li><strong>Our own cookies</strong> (exit1_ft and exit1_lt) remember for up to 400 days where you came from. If you sign up, we store that with your account.</li>
                      <li><strong>Vercel Speed Insights</strong> measures how fast this website loads.</li>
                      <li><strong>Sign-in cookies</strong> keep you logged in to the app.</li>
                    </ul>
                    <p className="text-foreground/70 mb-4">
                      Checks are different. They look at the addresses you monitor from our servers, and add no script and no cookie to your site.
                    </p>
                    <p className="text-foreground/70">
                      You can block or delete cookies in your browser. This website works without them, but you need cookies to sign in to the app.
                    </p>
                  </CardContent>
                </InsetCard>

                <InsetCard className="mb-8">
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Contact Us</h2>
                    <p className="text-foreground/70 mb-4">
                      If you have any questions about this privacy policy or our data practices, please contact us:
                    </p>
                    <div className="space-y-2 text-foreground/70">
                      <p>Email: connect@exit1.dev</p>
                      <p>Website: https://exit1.dev</p>
                    </div>
                  </CardContent>
                </InsetCard>

                <InsetCard>
                  <CardContent className="p-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 tracking-tight">Changes to This Policy</h2>
                    <p className="text-foreground/70">
                      We may update this privacy policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the &ldquo;Last updated&rdquo; date.
                    </p>
                  </CardContent>
                </InsetCard>
              </div>
            </SectionContent>
          </PageSection>
        </PageContainer>
      </main>
    </PageShell>
  );
};

export default Privacy;
