import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Returns the visitor's country as seen by Vercel's edge. The consent banner
// logic uses it to decide the default Google consent state (denied for the
// EU/EEA, UK and Switzerland, granted elsewhere). Nothing is stored.
export function GET(request: Request) {
  const country = request.headers.get("x-vercel-ip-country") ?? "";
  return NextResponse.json(
    { country },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
