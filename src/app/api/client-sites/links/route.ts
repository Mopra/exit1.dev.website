import { NextRequest, NextResponse } from "next/server";
import { readAddress, withoutWww } from "@/lib/clientSites/addresses";
import { admit } from "@/lib/clientSites/gate";
import { findClientSites } from "@/lib/clientSites/links";
import { readPage } from "@/lib/clientSites/probe";

export const maxDuration = 30;

const LIMITS = { perVisitor: { limit: 10, windowSeconds: 600 }, visitorPerDay: 60, perHour: 300, perDay: 1500 };

/** The client sites a portfolio page links to. Fetches that one page. */
export async function POST(request: NextRequest) {
  const admitted = await admit(request, "client-sites-links", LIMITS, {
    read: (body) => {
      const given = (body as { url?: unknown } | null)?.url;
      return typeof given === "string" ? readAddress(given) : null;
    },
    unusable: "Please enter a web address, like youragency.com/work.",
  });
  if (admitted instanceof NextResponse) return admitted;
  const url = admitted.input;

  const page = await readPage(url.href);
  if (!page.ok) {
    const why =
      (page.status ?? 0) >= 500 && page.status !== 503
        ? `${url.hostname} answered with error ${page.status}.`
        : page.reason === "refused-us"
        ? `${url.hostname} did not let us read the page. That does not mean it is down.`
        : page.reason === "not-html"
          ? "That address is a file, not a page."
          : page.status === 404
            ? "That page was not found. Is the address right?"
            : `We could not open ${url.hostname}. Is the address right?`;
    return NextResponse.json({ error: `${why} You can paste the addresses of the client sites instead.` }, { status: 422 });
  }

  const own = new URL(page.url).hostname;
  const { sites, otherPages } = findClientSites(page.html, page.url);
  return NextResponse.json(
    { page: page.url, own, sites: sites.filter((s) => withoutWww(s) !== withoutWww(own)), otherPages },
    { headers: { "Cache-Control": "no-store" } },
  );
}
