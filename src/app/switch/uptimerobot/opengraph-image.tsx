import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Move from UptimeRobot to exit1.dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FFFCF0",
          color: "#1a1a1a",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", fontSize: "28px", fontWeight: 600, color: "#277E61" }}>
          exit1.dev
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: "88px", fontWeight: 700, lineHeight: 1.05 }}>
            Move from UptimeRobot to exit1.dev
          </div>
          <div style={{ display: "flex", fontSize: "34px", color: "#5a5a5a", marginTop: "28px" }}>
            The steps, the time it takes, and what does not come along.
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
