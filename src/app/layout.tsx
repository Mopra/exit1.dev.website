import type { Metadata } from "next";
import { DM_Sans, Space_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import StickyCTABar from "@/components/StickyCTABar";
import FilteredSpeedInsights from "@/components/FilteredSpeedInsights";
import DeferredAnalytics from "@/components/DeferredAnalytics";
import FirstTouch from "@/components/FirstTouch";
import { siteGraph } from "@/lib/siteSchema";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ['system-ui', 'arial', 'sans-serif']
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "700"],
  preload: true,
  fallback: ['monospace']
});

// Dark theme tokens mirrored from the app (exit1.dev/src/style.css .dark block).
// Applied site-wide via the body wrapper so header, footer, and all pages
// inherit the app-aligned dark palette.
const appDarkTheme: React.CSSProperties & Record<string, string> = {
  "--background": "#0A0A0F",
  "--foreground": "oklch(0.9851 0 0)",
  "--card": "oklch(0.235 0.014 285)",
  "--card-foreground": "oklch(0.9851 0 0)",
  "--popover": "oklch(0.155 0.014 285)",
  "--popover-foreground": "oklch(0.9851 0 0)",
  "--primary": "oklch(0.5854 0.1022 167.0051)",
  // Darker than --primary: white on --primary is only 3.98:1.
  "--primary-fill": "oklch(0.55 0.1022 167.0051)",
  "--primary-foreground": "oklch(1 0 0)",
  "--secondary": "oklch(0.235 0.014 285)",
  "--secondary-foreground": "oklch(0.9851 0 0)",
  "--muted": "oklch(0.278 0.014 285)",
  "--muted-foreground": "oklch(0.7090 0 0)",
  "--accent": "oklch(0.3715 0 0)",
  "--accent-foreground": "oklch(0.9851 0 0)",
  "--success": "oklch(0.78 0.17 152)",
  "--success-foreground": "oklch(0 0 0)",
  "--warning": "oklch(0.85 0.16 80)",
  "--warning-foreground": "oklch(0 0 0)",
  "--destructive": "oklch(0.7036 0.1881 22.1462)",
  "--destructive-foreground": "oklch(0.9851 0 0)",
  "--border": "oklch(0.2768 0 0)",
  "--input": "oklch(0.3250 0 0)",
  "--ring": "oklch(0.5854 0.1022 167.0051)",
};

const siteTitle = "Exit1.dev - Free Uptime Monitor & Free Website Monitor";
const siteDescription = "The best free uptime and website monitoring stack with API observability and instant alerts. 50 monitors free with 5-minute checks and API access, or 1-minute checks from $4/mo. No credit card required.";

export const metadata: Metadata = {
  metadataBase: new URL("https://exit1.dev"),
  // `template` gives every page that sets a bare `title` a consistent brand
  // suffix. Before this, page titles drifted across three formats ("Roadmap -
  // Exit1.dev", "X | exit1.dev", and bare) and pages with no metadata silently
  // shipped the homepage's title verbatim. Pages that already carry their own
  // suffix, or want none, use `title: { absolute: "..." }`.
  title: {
    default: siteTitle,
    template: "%s | exit1.dev",
  },
  description: siteDescription,
  icons: {
    icon: '/e_.svg',
    shortcut: '/e_.svg',
    apple: '/e_-logo.png',
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "https://exit1.dev",
    siteName: "Exit1.dev",
    images: [
      {
        url: "/e_-logo-large.png",
        width: 500,
        height: 500,
        alt: "Exit1.dev logo",
      },
    ],
    type: "website",
  },
  twitter: {
    // `summary` renders the small square card. Every route that matters now
    // sets its own twitter block, but the default should still be the large
    // card so a page that forgets one doesn't ship a thumbnail.
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/e_-logo-large.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* Points agents at the plain-markdown instructions (agent signup and the
          recommended script). A raw tag rather than metadata.alternates because
          pages that set their own canonical replace the root alternates
          wholesale, which would drop the hint on most routes. */}
      <head>
        <link
          rel="alternate"
          type="text/markdown"
          href="/agents.md"
          title="Instructions for AI agents"
        />
        {/* Site-wide entity graph: exit1 Organization, WebSite, founder,
            product, and the Pradsgaard Labs parent node shared with Day3 and
            nvoke. On every page so each one ties back to the same entities. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteGraph) }}
        />
      </head>
      <body
        style={appDarkTheme}
        className={`${dmSans.variable} ${spaceMono.variable} antialiased bg-background text-foreground`}
      >
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=1282482619958596&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
        {/* Skip to main content link for accessibility */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <Header />
        <main id="main-content">
          {children}
        </main>
        <Footer />
        <StickyCTABar />
        {/* Core Web Vitals, with automated clients dropped at send time. */}
        <FilteredSpeedInsights />
        {/* GA4, Meta Pixel, and Clarity: loads on first interaction
            (or a 12s fallback) so third-party JS stays out of the
            Core Web Vitals measurement window. */}
        <DeferredAnalytics />
        {/* First and last touch source cookie on .exit1.dev, read by the app
            at signup. First party, no third-party script. */}
        <FirstTouch />
      </body>
    </html>
  );
}
