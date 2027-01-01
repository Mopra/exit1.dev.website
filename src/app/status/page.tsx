import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import StructuredData from "@/components/StructuredData";
import { PageHero } from "@/components/PageHero";
import { PageContainer, PageSection, PageShell, SectionContent } from "@/components/PageLayout";
import { StatusDirectory } from "@/components/status/StatusDirectory";
import { buildSignupUrl } from "@/lib/cta";
import { latestChange, liveFeedUrl } from "@/lib/liveStatus";
import { getStatusIndex } from "@/lib/statusPageData";

// Bounds how old the uptime figures get, at the pace the backend rebuilds them.
// Status changes do not wait for it: the runners push /api/status-refresh with
// hub=true, which expires this page at once. It is one page, so hourly is cheap.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Live Status & Uptime of Popular Sites",
  description:
    "Real-time status and 60-day uptime history for popular websites and APIs, monitored continuously by exit1.dev. Search and check if a site is down right now.",
  alternates: {
    canonical: "https://exit1.dev/status",
    // The same statuses as JSON, for tools and agents that want the state now.
    types: { "application/json": liveFeedUrl() },
  },
  openGraph: {
    title: "Live Status & Uptime of Popular Sites | exit1.dev",
    description:
      "Real-time status and 60-day uptime history for popular websites and APIs, monitored by exit1.dev.",
    type: "website",
    url: "https://exit1.dev/status",
  },
};

export default async function StatusHubPage() {
  const monitors = await getStatusIndex();
  const total = monitors.length;
  const changedAt = latestChange(monitors);

  // No ItemList: Google shows no list result for this kind of page, and 600
  // entries repeated what the plain links below already say, in 180 KB.
  const structuredData = {
    name: "Live status & uptime of popular sites",
    description: `Current status and 30-day uptime of ${total} popular websites and APIs, monitored by exit1.dev.`,
    url: "https://exit1.dev/status",
    ...(changedAt ? { dateModified: new Date(changedAt).toISOString() } : {}),
    isPartOf: { "@type": "WebSite", name: "exit1.dev", url: "https://exit1.dev" },
  };

  return (
    <>
      {total > 0 && <StructuredData type="CollectionPage" data={structuredData} />}
      <PageShell>
        <main>
          <PageContainer>
            <PageHero
              size="lg"
              breadcrumb={<Breadcrumbs items={[{ name: "Status", href: "/status" }]} />}
            >
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
                Live status &amp; uptime
              </h1>
              <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed">
                Real-time status and 60-day uptime history for {total > 0 ? total : "hundreds of"} popular
                sites and APIs, monitored continuously by exit1.dev.
              </p>
              <p className="mt-6 text-base text-foreground/60">
                Want this for your own site?{" "}
                <Link
                  href={buildSignupUrl({ campaign: "status_index", medium: "status_hero" })}
                  className="inline-flex items-center gap-1 font-medium text-foreground hover:underline interactive"
                >
                  Monitor it free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </p>
            </PageHero>

            <PageSection className="py-12 sm:py-16">
              <SectionContent size="lg">
                {total === 0 ? (
                  <p className="text-muted-foreground">No public monitors are available yet. Check back soon.</p>
                ) : (
                  <StatusDirectory monitors={monitors} live />
                )}

                {/* Crawlable explainer: targets "website status checker",
                    "is it down right now", "real-time uptime" intent. */}
                <div className="mt-16 max-w-3xl">
                  <h2 className="mb-3 text-xl font-semibold">Is it down right now?</h2>
                  <p className="text-sm leading-relaxed text-foreground/70">
                    Pick any site or API above to see whether it&apos;s down right now, its
                    uptime percentage, average response time and its outages. Almost every figure
                    is an independent, third-party measurement: exit1.dev probes the target around
                    the clock and tests a failure again from a second region. A few services block
                    automated checks. For those we read the service&apos;s own status page, and the
                    page says so. A status change shows here within minutes. Uptime percentages are
                    updated at least twice a day.
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-foreground/70">
                    Want this for your own website or API?{" "}
                    <Link href={buildSignupUrl({ campaign: "status_index", medium: "status_about" })} className="font-medium text-foreground hover:underline interactive">
                      Start monitoring free
                    </Link>
                    : 5-minute checks, instant alerts and a public{" "}
                    <Link href="/status-pages" className="font-medium text-foreground hover:underline interactive">
                      status page
                    </Link>{" "}
                    of your own, no credit card required.
                  </p>
                </div>
              </SectionContent>
            </PageSection>
          </PageContainer>
        </main>
      </PageShell>
    </>
  );
}
