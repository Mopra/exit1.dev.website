import { Suspense } from "react";
import { Metadata } from "next";
import Link from "next/link";
import StructuredData from "@/components/StructuredData";
import MxLookupTool from "./MxLookupTool";
import {
  PageShell,
  PageContainer,
  PageSection,
  SectionContent,
} from "@/components/PageLayout";
import { ToolPageHero } from "@/components/ToolPageHero";
import { buildSignupUrl } from "@/lib/cta";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ToolsNav } from "@/components/ToolsNav";
import { RelatedTools } from "@/components/tools/RelatedTools";

// "mx record lookup" had 879 impressions at position 11 and zero clicks over
// three months with no dedicated page: it landed on the general DNS checker.
// /blog/free-mx-record-lookup (folded into the DNS checker in August 2026)
// redirects here, and its explanations live on in the sections below.
// The title is absolute (no brand suffix) so the exact query leads and the
// whole title fits in a search result.
const TITLE = "MX Record Lookup: Check MX Records for Any Domain, Free";
const DESCRIPTION =
  "Free MX record lookup. See a domain's mail servers and priorities, which provider handles its email, and whether SPF and DMARC are set. No signup.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords:
    "mx record lookup, mx lookup, check mx records, mx record checker, mx check, find mx records for domain, mail server lookup, email provider lookup, spf check, dmarc check",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "https://exit1.dev/tools/mx-lookup",
  },
  twitter: {
    title: TITLE,
    description: DESCRIPTION,
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/tools/mx-lookup",
  },
};

const LAST_UPDATED_ISO = "2027-01-02";
const LAST_UPDATED_DISPLAY = "January 2, 2027";

const howToSteps = [
  {
    name: "Enter a domain",
    text: "Type a domain such as example.com. A full URL or an email address works too: the tool uses the domain part.",
  },
  {
    name: "Run the MX record lookup",
    text: "Our server queries the domain's MX records, resolves each mail server hostname to its IPv4 and IPv6 addresses, and reads the SPF record and the DMARC policy.",
  },
  {
    name: "Read the mail report",
    text: "See every mail server with its priority and addresses, the email provider behind them, whether SPF and DMARC are present, and a list of anything that would stop mail from arriving.",
  },
];

// A full MX record set as it appears in a zone file, for the "how to read it"
// section. Google's long-standing five-server layout shows equal priorities.
const exampleZone = [
  "example.com.    3600    IN    MX    1     aspmx.l.google.com.",
  "example.com.    3600    IN    MX    5     alt1.aspmx.l.google.com.",
  "example.com.    3600    IN    MX    5     alt2.aspmx.l.google.com.",
  "example.com.    3600    IN    MX    10    alt3.aspmx.l.google.com.",
  "example.com.    3600    IN    MX    10    alt4.aspmx.l.google.com.",
].join("\n");

const mxReveals = [
  {
    title: "Which email provider the domain uses",
    body: "The hostnames give it away: Google, Microsoft, Proton, Zoho, or a server the company runs itself.",
  },
  {
    title: "Whether there is a fallback",
    body: "More than one MX record means mail has somewhere to go when the first server is down.",
  },
  {
    title: "Whether the domain takes email at all",
    body: "A null MX says it takes none. With no MX records at all, messages rarely arrive.",
  },
];

const mxIssues = [
  {
    code: "No MX records",
    title: "The domain has nowhere to deliver mail",
    body: "Without MX records senders fall back to the domain's own A record, and the web server at that address rarely accepts mail. If the domain should receive email, add the MX records your mail provider lists. If it should not, publish a null MX record so senders stop at once.",
  },
  {
    code: "MX does not resolve",
    title: "A mail server hostname has no address",
    body: "An MX record names a server, and that name needs its own A or AAAA record. A typo, or a server that was retired without removing its MX record, leaves senders with a name that leads nowhere. If it is the lowest priority number, every message is delayed while senders work down the list.",
  },
  {
    code: "MX is a CNAME",
    title: "The mail server name is an alias",
    body: "The DNS standard (RFC 2181) says an MX record must point at a name with its own address record, never at a CNAME. Many receivers cope with it, some do not, and the failures are hard to trace because they depend on who is sending.",
  },
  {
    code: "MX is an IP address",
    title: "The record holds an address instead of a hostname",
    body: "MX records take a hostname. An IP address in that field is read as a name that does not exist, so mail to the domain bounces. Create an A record for the address and point the MX record at that name.",
  },
  {
    code: "Mixed providers",
    title: "MX records from an old provider were left behind",
    body: "After a move from one email provider to another, the old MX records often stay in the zone. Senders then deliver part of your mail to mailboxes nobody reads any more. Every MX record should belong to the service that holds your mailboxes, or to the filtering gateway in front of it.",
  },
  {
    code: "No SPF",
    title: "No list of who may send for the domain",
    body: "SPF is a TXT record that names the servers allowed to send email for your domain. Without it receivers cannot tell your mail from a forgery, and more of it lands in spam. One domain may have only one SPF record: two is an error that fails every check.",
  },
  {
    code: "No DMARC",
    title: "Receivers have no policy to apply",
    body: "DMARC tells receivers what to do when a message fails both SPF and DKIM, and where to send reports. Google and Yahoo require it from bulk senders. A policy of none blocks nothing, it only collects reports if the record has a rua= address. Quarantine or reject asks receivers to stop forged mail.",
  },
];

const cliCommands = [
  {
    label: "Look up MX records on macOS or Linux",
    command: "dig example.com MX +short",
    body: "Prints each mail server with its priority number in front. The lowest number is tried first.",
  },
  {
    label: "Look up MX records on Windows",
    command: "nslookup -type=mx example.com",
    body: "The same lookup with the tool that ships with Windows. The priority is shown as MX preference.",
  },
  {
    label: "Check the SPF record",
    command: "dig example.com TXT +short",
    body: "SPF is one of the domain's TXT records: the one that starts with v=spf1.",
  },
  {
    label: "Check the DMARC policy",
    command: "dig _dmarc.example.com TXT +short",
    body: "DMARC lives on the _dmarc subdomain. The p= tag is the policy: none, quarantine or reject.",
  },
];

const providerMx = [
  { provider: "Google Workspace", pattern: "smtp.google.com (older setups: aspmx.l.google.com)" },
  { provider: "Microsoft 365", pattern: "yourdomain-com.mail.protection.outlook.com" },
  { provider: "Proton Mail", pattern: "mail.protonmail.ch, mailsec.protonmail.ch" },
  { provider: "Zoho Mail", pattern: "mx.zoho.com, mx2.zoho.com, mx3.zoho.com" },
  { provider: "Fastmail", pattern: "in1-smtp.messagingengine.com, in2-smtp.messagingengine.com" },
  { provider: "iCloud Mail", pattern: "mx01.mail.icloud.com, mx02.mail.icloud.com" },
  { provider: "Cloudflare Email Routing", pattern: "route1.mx.cloudflare.net, route2, route3" },
  { provider: "Namecheap Private Email", pattern: "mx1.privateemail.com, mx2.privateemail.com" },
];

const glossary = [
  {
    term: "MX record",
    body: "Mail exchanger record. A DNS record that names the server accepting email for a domain. When someone writes to you@example.com, the sending server looks up the MX records for example.com to learn where to deliver.",
  },
  {
    term: "Priority",
    body: "The number in front of each MX record, also called preference. Senders try the lowest number first and move to the next one only when a server does not answer. Records with the same number share the load.",
  },
  {
    term: "Backup MX",
    body: "A second mail server with a higher priority number. It takes mail while the main server is down and passes it on later. Large hosted providers often publish a single MX name that already points at many servers.",
  },
  {
    term: "Null MX",
    body: "An MX record with priority 0 and a single dot as the target (RFC 7505). It states that the domain accepts no email at all, so senders fail at once instead of retrying for days.",
  },
  {
    term: "SPF",
    body: "Sender Policy Framework. A TXT record on the domain listing which servers may send its email. It ends in -all (reject the rest), ~all (treat the rest as suspicious) or ?all (no opinion).",
  },
  {
    term: "DKIM",
    body: "DomainKeys Identified Mail. A signature added to each outgoing message, checked against a public key in DNS. The key sits under a selector name chosen by the sending service, which is why a lookup tool cannot find it from the domain alone.",
  },
  {
    term: "DMARC",
    body: "A TXT record at _dmarc.yourdomain that tells receivers what to do with mail failing SPF and DKIM (none, quarantine or reject) and where to send reports. A subdomain without its own record uses its parent's, and there the sp= tag decides when it is set.",
  },
  {
    term: "TTL",
    body: "Time to live. How long resolvers may cache a record. After you change MX records, some senders keep delivering to the old servers until the TTL runs out, so keep the old mailboxes open during a move.",
  },
];

const faq = [
  {
    question: "What is an MX record lookup?",
    answer:
      "An MX record lookup asks DNS which mail servers accept email for a domain. The answer is a list of hostnames, each with a priority number that sets the order senders try them in. This tool shows that list, resolves every mail server to its IP addresses, names the email provider behind them, and checks whether the domain has SPF and DMARC records.",
  },
  {
    question: "How do I check the MX records for a domain?",
    answer:
      "Enter the domain above and the lookup runs at once, with no signup. On the command line the same lookup is 'dig example.com MX +short' on macOS and Linux, or 'nslookup -type=mx example.com' on Windows. The tool adds what those commands leave out: the addresses behind each server, the provider, and the SPF and DMARC records.",
  },
  {
    question: "What does the priority number on an MX record mean?",
    answer:
      "It sets the order. A sending server tries the MX record with the lowest number first and moves to the next one only if that server does not answer. Two records with the same number share the mail between them. The numbers themselves carry no meaning beyond their order, so 1 and 5 behave the same as 10 and 20.",
  },
  {
    question: "How can I find out which email provider a domain uses?",
    answer:
      "Look at the hostnames in its MX records. Names ending in google.com mean Google Workspace or Gmail, mail.protection.outlook.com means Microsoft 365, protonmail.ch means Proton Mail, and so on. This tool matches the hostnames against a list of common providers and shows the name. If the MX records point at a filtering gateway such as Mimecast or Proofpoint, the mailboxes may live with another provider behind it.",
  },
  {
    question: "Can two MX records have the same priority?",
    answer:
      "Yes, and it is common. When two records share a priority number, senders pick between them at random, which spreads the mail across both servers. Google's older setup does this with alt1 and alt2 both at priority 5.",
  },
  {
    question: "My MX records are correct, so why does my email go to spam?",
    answer:
      "MX records only control where mail for your domain is delivered. Whether the mail you send is trusted depends on SPF, DKIM and DMARC. Check the SPF and DMARC section of the result above: a missing record, or two SPF records, is the usual cause.",
  },
  {
    question: "Why does my domain have no MX records?",
    answer:
      "Either email was never set up for it, or the records were removed, often during a move between DNS providers when only the website records were copied. Without MX records senders try the domain's own address, and the web server there rarely accepts mail. Add the records your email provider lists in its setup guide, or publish a null MX record if the domain should not receive mail.",
  },
  {
    question: "Does this tool check SPF, DKIM and DMARC?",
    answer:
      "It checks SPF and DMARC. For SPF it shows the record and how it ends (-all, ~all, ?all or +all) and flags a domain with more than one SPF record. For DMARC it shows the record and its policy. It does not check DKIM, because a DKIM key is stored under a selector name that only the sending service knows.",
  },
  {
    question: "How long do MX record changes take to work?",
    answer:
      "As long as the TTL on the old record. Resolvers cache MX records for that time, commonly one hour, sometimes up to a day. Until it runs out, some senders still deliver to the old mail servers. Lower the TTL a day before a planned move and keep the old mailboxes reachable until the change has spread.",
  },
  {
    question: "Is this MX lookup free?",
    answer:
      "Yes. There is no signup and no account. Lookups are limited to 20 a minute per visitor to keep the service fast for everyone. You can copy the report, download it as a text file, or share a link that runs the same lookup again.",
  },
  {
    question: "Can exit1.dev monitor my domain after the lookup?",
    answer:
      "A lookup shows the state right now. exit1.dev checks continuously: website and API uptime, SSL certificate expiry and domain expiry (domain expiry on Nano and Pro), with alerts by email, Slack, Discord, Teams or webhook. You can also add your mail server's hostname as a ping check, so you hear about it when the server stops answering.",
  },
];

export default function MxLookupPage() {
  return (
    <>
      <StructuredData
        type="WebPage"
        data={{
          name: "MX Record Lookup",
          description:
            "Free MX record lookup. Shows a domain's mail servers with priority, the email provider behind them, and whether SPF and DMARC records are present.",
          url: "https://exit1.dev/tools/mx-lookup",
          dateModified: LAST_UPDATED_ISO,
          publisher: {
            "@type": "Organization",
            name: "exit1.dev",
            url: "https://exit1.dev",
          },
        }}
      />
      <StructuredData
        type="SoftwareApplication"
        data={{
          name: "MX Record Lookup",
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Web",
          url: "https://exit1.dev/tools/mx-lookup",
          description:
            "Free online MX record lookup. Resolves MX records with priority and IP addresses, detects the email provider, and checks SPF and DMARC.",
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
          },
          publisher: {
            "@type": "Organization",
            name: "exit1.dev",
            url: "https://exit1.dev",
          },
        }}
      />
      <StructuredData
        type="HowTo"
        data={{
          name: "How to check the MX records for any domain",
          description:
            "Use the exit1.dev MX record lookup to find a domain's mail servers, their priority, the email provider, and its SPF and DMARC records.",
          step: howToSteps.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.name,
            text: s.text,
          })),
        }}
      />
      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }}
      />

      <PageShell>
        <PageContainer>
          <ToolPageHero
            toolName="MX Lookup"
            href="/tools/mx-lookup"
            title="MX Record Lookup"
            description="An MX record lookup shows which mail servers accept email for a domain and in what order senders try them. Enter a domain to see its MX records with priority, the email provider behind them, and whether SPF and DMARC are set. Free, no signup required."
          />

          {/* Tool Section: directly under the title, so the form shows without scrolling */}
          <PageSection>
            <SectionContent size="md" className="pt-8 pb-12 sm:pt-10 sm:pb-16">
              <Suspense>
                <MxLookupTool />
              </Suspense>
            </SectionContent>
          </PageSection>

          {/* Tools Navigation */}
          <PageSection>
            <SectionContent size="md" className="py-6">
              <ToolsNav current="/tools/mx-lookup" />
            </SectionContent>
          </PageSection>

          {/* Example result: static, so crawlers see it */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                What You Get
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Here&apos;s an example of an MX lookup report. Try it above with
                any domain.
              </p>
              <div
                className="bg-foreground/[0.02] border border-foreground/10 rounded-xl p-6 sm:p-8"
                aria-label="Example MX record lookup result"
              >
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-foreground/10">
                  <div className="w-8 h-8 rounded-lg bg-success/10 border border-success/20 flex items-center justify-center text-xs font-bold text-success">
                    MX
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-success">
                      2 MX records found
                    </p>
                    <p className="text-xs text-muted-foreground">
                      example.com · looked up in 41ms · Proton Mail
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg bg-background/40 border border-foreground/5">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-foreground/5 border border-foreground/10 text-foreground/80">
                          10
                        </span>
                        <span className="text-sm font-mono">
                          mail.protonmail.ch
                        </span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary">
                        Proton Mail
                      </span>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-background/40 border border-foreground/5">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-foreground/5 border border-foreground/10 text-foreground/80">
                          20
                        </span>
                        <span className="text-sm font-mono">
                          mailsec.protonmail.ch
                        </span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary">
                        Proton Mail
                      </span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 mt-6 pt-4 border-t border-foreground/10">
                  <div className="flex justify-between py-2">
                    <span className="text-xs text-muted-foreground">SPF</span>
                    <span className="text-sm font-medium text-success">
                      Found, soft fail (~all)
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-xs text-muted-foreground">DMARC</span>
                    <span className="text-sm font-medium text-success">
                      Found, policy quarantine
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-8 space-y-4 text-sm text-muted-foreground leading-relaxed max-w-3xl mx-auto">
                <p>
                  The lookup starts with the domain&apos;s{" "}
                  <strong className="text-foreground">MX records</strong>: the
                  mail servers that accept its email, each with a{" "}
                  <strong className="text-foreground">priority</strong> number.
                  Senders try the lowest number first. The tool then resolves
                  every mail server to its IP addresses, so a record that points
                  at a name with no address shows up at once.
                </p>
                <p>
                  From the hostnames it works out the{" "}
                  <strong className="text-foreground">email provider</strong>,
                  for example Google, Microsoft 365 or Proton Mail.
                  Then it reads the two records people check next:{" "}
                  <strong className="text-foreground">SPF</strong>, which lists
                  who may send for the domain, and{" "}
                  <strong className="text-foreground">DMARC</strong>, which tells
                  receivers what to do with mail that fails the checks.
                </p>
                <p>
                  Need the other record types too? The{" "}
                  <Link
                    href="/tools/dns-checker"
                    className="text-primary underline underline-offset-2"
                  >
                    DNS lookup tool
                  </Link>{" "}
                  returns A, AAAA, NS, TXT, SOA, CAA and CNAME alongside MX, and
                  the{" "}
                  <Link
                    href="/tools/nameserver-lookup"
                    className="text-primary underline underline-offset-2"
                  >
                    nameserver lookup
                  </Link>{" "}
                  shows which DNS provider serves those records.
                </p>
              </div>
            </SectionContent>
          </PageSection>

          {/* How It Works */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
                How It Works
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">1</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Enter Domain</h3>
                  <p className="text-sm text-muted-foreground">
                    Type a domain, a URL or an email address. We use the domain
                    part.
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">2</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    We Query the Mail Records
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    We read the MX records, resolve each mail server to its
                    addresses, and fetch the SPF record and the DMARC policy.
                  </p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-primary font-bold text-lg">3</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2">
                    Get Your Report
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    See every mail server with its priority, the email provider,
                    SPF and DMARC status, and anything that needs fixing. Copy,
                    download, or share.
                  </p>
                </div>
              </div>
            </SectionContent>
          </PageSection>

          {/* Reading MX records */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                How to Read MX Records
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Every MX record has two parts: a priority number and the
                hostname of a mail server.
              </p>
              <div className="max-w-3xl mx-auto">
                <pre className="text-xs sm:text-sm font-mono text-foreground/80 bg-background/40 border border-foreground/5 rounded-lg p-4 overflow-x-auto">
                  <code>{exampleZone}</code>
                </pre>
                <div className="mt-6 space-y-4 text-sm text-muted-foreground leading-relaxed">
                  <p>
                    This is a domain on Google Workspace. Senders try priority 1
                    first. If that server does not answer they move to the two
                    servers at priority 5, picking either one, and then to
                    priority 10. Mail keeps arriving even when one server is
                    down. The number 3600 is the TTL in seconds: resolvers keep
                    the answer for an hour.
                  </p>
                  <p>
                    If the hostnames do not belong to the email provider you
                    pay for, that is the problem to fix first.
                  </p>
                </div>
                <h3 className="font-semibold text-lg mt-10 mb-4">
                  What MX records tell you about a domain
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {mxReveals.map((item) => (
                    <div
                      key={item.title}
                      className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                    >
                      <h4 className="font-semibold text-sm mb-1.5">
                        {item.title}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </SectionContent>
          </PageSection>

          {/* Glossary */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                MX Record Glossary
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Plain definitions of the terms that come up in an MX record
                lookup.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl mx-auto">
                {glossary.map((item) => (
                  <div
                    key={item.term}
                    id={`glossary-${item.term.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}
                    className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <h3 className="font-semibold mb-1.5">{item.term}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          {/* Common problems */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Common MX Record Problems
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                What an MX lookup can show is broken, and what each one does to
                your email.
              </p>
              <div className="space-y-4 max-w-3xl mx-auto">
                {mxIssues.map((err) => (
                  <div
                    key={err.code}
                    id={`issue-${err.code.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`}
                    className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <code className="inline-block text-xs font-mono px-2 py-1 rounded-md bg-warning/10 border border-warning/20 text-warning mb-3">
                      {err.code}
                    </code>
                    <h3 className="font-semibold mb-2">{err.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {err.body}
                    </p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          {/* Command line */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Check MX Records From the Command Line
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Prefer a terminal? These commands run the same lookups.
              </p>
              <div className="space-y-4 max-w-3xl mx-auto">
                {cliCommands.map((c) => (
                  <div
                    key={c.command}
                    className="p-5 rounded-xl border border-foreground/10 bg-foreground/[0.02]"
                  >
                    <h3 className="font-semibold mb-3">{c.label}</h3>
                    <pre className="text-xs sm:text-sm font-mono text-foreground/80 bg-background/40 border border-foreground/5 rounded-lg p-3 mb-3 overflow-x-auto">
                      <code>{c.command}</code>
                    </pre>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {c.body}
                    </p>
                  </div>
                ))}
              </div>
            </SectionContent>
          </PageSection>

          {/* Provider fingerprints */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                MX Records of Common Email Providers
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                The mail server hostnames show who handles a domain&apos;s
                email. The tool above recognises these and many more.
              </p>
              <div className="max-w-3xl mx-auto overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="py-3 pr-4 font-semibold">Provider</th>
                      <th className="py-3 font-semibold">MX hostnames</th>
                    </tr>
                  </thead>
                  <tbody>
                    {providerMx.map((p) => (
                      <tr key={p.provider}>
                        <td className="py-3 pr-4 font-medium whitespace-nowrap">
                          {p.provider}
                        </td>
                        <td className="py-3 font-mono text-xs text-muted-foreground break-all">
                          {p.pattern}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionContent>
          </PageSection>

          <RelatedTools current="/tools/mx-lookup" />

          {/* FAQ Section */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
                Frequently Asked Questions
              </h2>
              <div className="max-w-3xl mx-auto">
                <Accordion type="single" collapsible className="w-full">
                  {faq.map((item, i) => (
                    <AccordionItem
                      key={i}
                      value={`faq-${i}`}
                      className="border-primary/10"
                    >
                      <AccordionTrigger className="text-left text-base hover:text-primary hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </SectionContent>
          </PageSection>

          {/* Related Articles */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4">
                Learn More About Email DNS
              </h2>
              <p className="text-center text-muted-foreground mb-12 max-w-xl mx-auto">
                Guides on MX records, email authentication and DNS changes.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
                <Link
                  href="/blog/spf-dkim-dmarc-email-authentication-guide"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    SPF, DKIM and DMARC Explained
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    How the three email authentication records work together
                    and how to set them up.
                  </p>
                </Link>
                <Link
                  href="/blog/dns-record-types-explained"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    DNS Record Types Explained
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    A, AAAA, MX, CNAME, TXT, NS, SOA and CAA: what every record
                    type does and when you need it.
                  </p>
                </Link>
                <Link
                  href="/blog/how-to-check-dns-records"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    How to Check DNS Records
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Looking up records with dig, nslookup and online tools, step
                    by step.
                  </p>
                </Link>
                <Link
                  href="/blog/dns-propagation-how-long-do-changes-take"
                  className="group block p-6 rounded-xl border border-foreground/10 hover:border-primary/30 transition-colors"
                >
                  <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">
                    DNS Propagation Explained
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Why an MX change is not instant, how TTL and caching work,
                    and how to plan a mail move.
                  </p>
                </Link>
              </div>
            </SectionContent>
          </PageSection>

          {/* Trust and freshness */}
          <PageSection>
            <SectionContent size="md" className="py-6">
              <p className="text-center text-xs text-muted-foreground">
                Last updated{" "}
                <time dateTime={LAST_UPDATED_ISO}>{LAST_UPDATED_DISPLAY}</time>{" "}
                · Built and maintained by{" "}
                <Link
                  href="/"
                  className="underline underline-offset-2 hover:text-foreground transition-colors"
                >
                  exit1.dev
                </Link>
                : uptime, SSL, and domain monitoring with instant alerts.
              </p>
            </SectionContent>
          </PageSection>

          {/* CTA to full monitoring */}
          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <div className="text-center bg-primary/5 border border-primary/10 rounded-2xl p-8 sm:p-12">
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">
                  Keep the Whole Domain Healthy
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto mb-8">
                  A lookup shows the state right now. exit1.dev checks your websites and SSL certificates around the clock for free, and alerts you when something breaks. Domain expiry alerts are on the Nano plan ($9 a month) and Pro.
                </p>
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 text-base font-semibold"
                >
                  <a
                    href={buildSignupUrl({
                      campaign: "tool_mx_lookup",
                      medium: "tool_footer",
                    })}
                  >
                    Start Free Monitoring
                  </a>
                </Button>
              </div>
            </SectionContent>
          </PageSection>
        </PageContainer>
      </PageShell>
    </>
  );
}
