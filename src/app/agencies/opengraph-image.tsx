import { ogCard } from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "Uptime monitoring for web agencies by exit1.dev";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return ogCard({
    tag: "For web agencies",
    title: "Uptime monitoring for web agencies",
    text: "A monthly report with your logo, and a status page on the client's own domain.",
    points: ["Client reports", "Client status pages", "1,000 monitors on Pro", "$24 a month"],
  });
}
