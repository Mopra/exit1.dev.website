import { ogCard } from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "WordPress uptime monitor for client sites by exit1.dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return ogCard({
    tag: "For WordPress sites",
    title: "Know when your WordPress site goes down",
    text: "Checked from outside, so the alert comes even when WordPress is down.",
    points: ["50 sites free", "Checked every 5 minutes", "No card"],
  });
}
