import { ogCard } from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "We move you: switch to exit1.dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return ogCard({
    tag: "Switch tools",
    title: "Send me your sites. I set them up.",
    text: "Mail your list, or paste it yourself when you sign up.",
    points: ["Free, on any plan", "Any tool you leave", "50 monitors free"],
  });
}
