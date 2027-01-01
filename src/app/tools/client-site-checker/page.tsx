import { Metadata } from "next";
import Link from "next/link";
import StructuredData from "@/components/StructuredData";
import ClientSiteCheckerTool from "./ClientSiteCheckerTool";
import { PageContainer, PageSection, PageShell, SectionContent } from "@/components/PageLayout";
import { ToolPageHero } from "@/components/ToolPageHero";
import { ToolsNav } from "@/components/ToolsNav";
import { RelatedTools } from "@/components/tools/RelatedTools";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { buildSignupUrl } from "@/lib/cta";

const URL_HERE = "https://exit1.dev/tools/client-site-checker";
const TITLE = "Client Site Checker for Web Agencies: Which Sites Fail? Free";
const DESCRIPTION =
  "Paste your portfolio page or a list of client sites and see which ones fail: sites that do not open, certificate warnings, lapsed domains and www mistakes. Free, no signup.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  keywords:
    "client site checker, check multiple websites at once, bulk website checker, web agency tools, portfolio link checker, check client websites, bulk ssl checker, freelancer web tools, care plan website check",
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: URL_HERE },
  twitter: { title: TITLE, description: DESCRIPTION, card: "summary_large_image" },
  alternates: { canonical: URL_HERE },
};

const LAST_UPDATED_ISO = "2027-01-02";
const LAST_UPDATED_DISPLAY = "January 2, 2027";

const steps = [
  {
    name: "Paste one address",
    text: "Give us the page where you show your work. We read the links to other sites and leave out social media, maps, app stores and the like. Or paste up to 30 client sites yourself.",
  },
  {
    name: "Untick what is not a client",
    text: "You see the list before anything is checked. Your own site is on it too.",
  },
  {
    name: "See the worst first",
    text: "Results come in as they are ready. Each one says what is wrong in plain words, and how to see it with your own eyes.",
  },
];

const checks = [
  {
    title: "Does it open?",
    text: "One ordinary visit, like a browser makes. A site that does not answer or gives a server error gets a second try, because many failures are gone a moment later.",
  },
  {
    title: "Is the certificate good?",
    text: "A certificate that has ended or is for another name gives visitors a full page warning. You also see when the good ones end.",
  },
  {
    title: "With www and without",
    text: "Often one of the two works and the other gives an error. Nobody at the agency notices, because the bookmark has the good one.",
  },
  {
    title: "Is it still their site?",
    text: "\"Website expired\", a parking page, a suspended account or the server's own welcome page. The server says all is well, and the visitor sees none of the client's work.",
  },
  {
    title: "When does the domain end?",
    text: "For most endings we can read the date from the registry. In the weeks after the expiry day of a .com we also ask the registrar, because the registry moves its date by itself. Some countries do not publish a date, and then we show nothing.",
  },
];

const faq = [
  {
    question: "Does \"could not check\" mean the site is down?",
    answer:
      "No. Some sites keep out robots, and some firewalls drop visitors from data centres, where our server is. In both cases your client's visitors may see a perfectly good site. We tell you that we could not check, and you open it yourself.",
  },
  {
    question: "How sure are you about a problem?",
    answer:
      "When we say problem, we have seen what a visitor sees: an error page, a certificate that browsers refuse, or a name without an address. A site that does not answer or gives a server error gets a second try first. It is still one look from one place, so open the site yourself before you call the client.",
  },
  {
    question: "Why does it find no sites on my portfolio page?",
    answer:
      "Many portfolios link to case studies on the agency's own site, or load the links with a script. We only read the links that are in the page itself. Try the page with the list of projects, or paste the client addresses into the field.",
  },
  {
    question: "Do you keep my list?",
    answer:
      "No. The list and the results are not stored, there is no public result page, and we do not ask for your mail address. We only count checks and how many problems they find, never which sites. The count per visitor is there so nobody can use the tool to bother a website. Copy the result as text if you want to keep it.",
  },
  {
    question: "How many sites can I check?",
    answer:
      "Up to 30 at a time, and 6 runs in 10 minutes. If you have more than that, monitoring is the better tool: the free plan of exit1.dev holds 50 sites and checks them every 5 minutes.",
  },
  {
    question: "Can I check a site that is not mine?",
    answer:
      "Yes. We open the front page like any visitor would, a few times at most. We do not log in, scan for weaknesses or go deeper into the site.",
  },
];

export default function ClientSiteCheckerPage() {
  return (
    <>
      <StructuredData
        type="SoftwareApplication"
        data={{
          name: "Client Site Checker",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: URL_HERE,
          description: DESCRIPTION,
          dateModified: LAST_UPDATED_ISO,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          publisher: { "@type": "Organization", name: "exit1.dev", url: "https://exit1.dev" },
        }}
      />
      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          })),
        }}
      />

      <PageShell>
        <PageContainer>
          <ToolPageHero
            toolName="Client Site Checker"
            href="/tools/client-site-checker"
            title="Which client sites fail?"
            description="For web agencies and freelancers. Paste your portfolio page or a list of client sites, and see at once which ones do not open, give a warning or have lost their domain."
          />

          <PageSection>
            <SectionContent size="md" className="pt-8 pb-12 sm:pt-10 sm:pb-16">
              <ClientSiteCheckerTool />
            </SectionContent>
          </PageSection>

          <PageSection>
            <SectionContent size="md" className="py-6">
              <ToolsNav current="/tools/client-site-checker" />
            </SectionContent>
          </PageSection>

          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <div className="max-w-3xl mx-auto">
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">About one agency in four has one</h2>
                <p className="text-muted-foreground leading-relaxed">
                  In December 2026 we tested 100 web agencies: their own site and up to 5 client sites each.{" "}
                  <strong className="text-foreground">28 of them had a site with a real problem.</strong> A certificate
                  that ended months ago, a domain nobody renewed, an address that only works with www. These are sites
                  the agencies show off as their best work. A site you handed over two years ago does not tell you when
                  it breaks. (28 in 100 is true for these 100. It is no proof for every agency.)
                </p>
                <p className="text-muted-foreground leading-relaxed mt-4">
                  <Link
                    href="/blog/web-agency-client-sites-study-2026"
                    className="underline underline-offset-2 hover:text-foreground transition-colors"
                  >
                    Read what was wrong and how we tested
                  </Link>
                  .
                </p>
              </div>
            </SectionContent>
          </PageSection>

          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold mb-8">What we look at</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8">
                {checks.map((item) => (
                  <div key={item.title}>
                    <dt className="text-lg font-semibold mb-1.5">{item.title}</dt>
                    <dd className="text-muted-foreground leading-relaxed">{item.text}</dd>
                  </div>
                ))}
              </dl>
            </SectionContent>
          </PageSection>

          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold mb-8">How it works</h2>
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {steps.map((step, i) => (
                  <li key={step.name}>
                    <h3 className="text-lg font-semibold mb-1.5">
                      <span className="text-primary mr-2">{i + 1}.</span>
                      {step.name}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">{step.text}</p>
                  </li>
                ))}
              </ol>
            </SectionContent>
          </PageSection>

          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">Questions</h2>
              <div className="max-w-3xl mx-auto">
                <Accordion type="single" collapsible className="w-full">
                  {faq.map((item, i) => (
                    <AccordionItem key={item.question} value={`faq-${i}`} className="border-primary/10">
                      <AccordionTrigger className="text-left text-base hover:text-primary hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">{item.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </SectionContent>
          </PageSection>

          <RelatedTools current="/tools/client-site-checker" />

          <PageSection>
            <SectionContent size="md" className="py-6">
              <p className="text-center text-xs text-muted-foreground">
                Last updated <time dateTime={LAST_UPDATED_ISO}>{LAST_UPDATED_DISPLAY}</time> · Built and maintained by{" "}
                <Link href="/" className="underline underline-offset-2 hover:text-foreground transition-colors">
                  exit1.dev
                </Link>
                . Uptime, SSL and domain monitoring with instant alerts.
              </p>
            </SectionContent>
          </PageSection>

          <PageSection>
            <SectionContent size="md" className="py-16 sm:py-20">
              <div className="text-center bg-primary/5 border border-primary/10 rounded-2xl p-8 sm:p-12">
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">Let something else open them every day</h2>
                <p className="text-muted-foreground max-w-xl mx-auto mb-8">
                  exit1.dev opens up to 50 sites every 5 minutes on the free plan, and mails you when one fails. A second
                  region confirms it first. On Pro, each client can get a status page and a monthly report.{" "}
                  <Link href="/agencies" className="underline underline-offset-2 hover:text-foreground transition-colors">
                    More for agencies
                  </Link>
                  .
                </p>
                <Button asChild size="lg" className="rounded-full px-8 text-base font-semibold">
                  <a href={buildSignupUrl({ campaign: "client_site_checker", medium: "tool_footer" })}>Watch 50 sites for free</a>
                </Button>
              </div>
            </SectionContent>
          </PageSection>
        </PageContainer>
      </PageShell>
    </>
  );
}
