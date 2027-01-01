import { ImageResponse } from "next/og";

const OG_SIZE = { width: 1200, height: 630 };

interface OgCard {
  tag: string;
  title: string;
  text: string;
  points: string[];
}

/** Share image for a page, in the look of src/app/opengraph-image.tsx. */
export function ogCard({ tag, title, text, points }: OgCard) {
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
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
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
            <div style={{ display: "flex", fontSize: "22px", fontWeight: 600, color: "#1a1a1a" }}>
              exit1.dev
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "16px",
              fontFamily: "monospace",
              color: "#277E61",
              textTransform: "uppercase",
              letterSpacing: "0.12em",
              padding: "8px 14px",
              borderRadius: "999px",
              border: "1px solid rgba(47, 143, 111, 0.3)",
              background: "rgba(47, 143, 111, 0.06)",
            }}
          >
            {tag}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", flexGrow: 1 }}>
          <div
            style={{
              display: "flex",
              fontSize: "80px",
              fontWeight: 700,
              color: "#1a1a1a",
              lineHeight: 1.05,
              letterSpacing: "-0.025em",
              textWrap: "balance",
              maxWidth: "1040px",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "32px",
              color: "#5a5a5a",
              marginTop: "24px",
              maxWidth: "960px",
              lineHeight: 1.3,
            }}
          >
            {text}
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px" }}>
          {points.map((point) => (
            <div
              key={point}
              style={{
                display: "flex",
                fontSize: "18px",
                color: "#1a1a1a",
                padding: "10px 18px",
                borderRadius: "999px",
                border: "1px solid rgba(0,0,0,0.08)",
                background: "rgba(0,0,0,0.02)",
              }}
            >
              {point}
            </div>
          ))}
        </div>
      </div>
    ),
    OG_SIZE
  );
}
