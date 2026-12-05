import { ImageResponse } from "next/og";
import { getCompetitor } from "@/content/competitors";

export const runtime = "nodejs";
export const alt = "exit1.dev compared with another uptime monitor";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Same card as src/app/blog/[slug]/opengraph-image.tsx, so a shared compare
// link shows the competitor name and not the square logo fallback.
export default async function Image({
  params,
}: {
  params: Promise<{ competitor: string }>;
}) {
  const { competitor: slug } = await params;
  const c = getCompetitor(slug);

  const title = c ? `${c.name} alternative` : "Uptime monitor alternatives";
  const subtitle = c
    ? c.heroSubtitle
    : "exit1.dev next to the monitor you use now, free plan and paid plan.";

  // Scale the headline down as it gets longer so it never overflows the card.
  const titleSize = title.length > 26 ? 72 : 88;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#FFFCF0",
          padding: "72px",
        }}
      >
        {/* Top row: brand + section */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "#277E61",
                color: "#FFFCF0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              e
            </div>
            <div style={{ fontSize: "22px", fontWeight: 600, color: "#1a1a1a" }}>
              exit1.dev
            </div>
          </div>
          <div
            style={{
              fontSize: "16px",
              fontFamily: "monospace",
              color: "#277E61",
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              padding: "8px 14px",
              borderRadius: "999px",
              border: "1px solid rgba(47, 143, 111, 0.3)",
              background: "rgba(47, 143, 111, 0.06)",
              display: "flex",
            }}
          >
            Compare
          </div>
        </div>

        {/* Center: headline + one-line pitch */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flexGrow: 1,
            marginTop: "20px",
          }}
        >
          <div
            style={{
              fontSize: `${titleSize}px`,
              fontWeight: 700,
              color: "#1a1a1a",
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
              maxWidth: "1000px",
              display: "flex",
            }}
          >
            {title}
          </div>
          <div
            style={{
              marginTop: "28px",
              fontSize: "30px",
              color: "#5a5a5a",
              lineHeight: 1.35,
              maxWidth: "960px",
              display: "flex",
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom: what the page is */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "32px",
            fontSize: "22px",
            color: "#5a5a5a",
          }}
        >
          <div style={{ display: "flex" }}>Free plan and paid plan, side by side</div>
          <div style={{ display: "flex" }}>50 monitors free</div>
        </div>
      </div>
    ),
    {
      ...size,
      // Image routes under a dynamic segment render as a plain function (no
      // ISR), so without this every social unfurl re-renders the PNG. The
      // data only changes on deploy, and the CDN cache resets then anyway.
      headers: {
        "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=86400",
      },
    }
  );
}
