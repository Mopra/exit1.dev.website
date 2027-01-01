import { ogCard } from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "Move from UptimeRobot to exit1.dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return ogCard({
    tag: "Switch tools",
    title: "Move from UptimeRobot to exit1.dev",
    text: "The steps, the time it takes, and what does not come along.",
    points: ["Read-only key", "Or paste your list", "50 monitors free"],
  });
}
