import React from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SwitchMailLink } from "@/components/SwitchMailLink";
import { cn } from "@/lib/utils";

interface MoveOfferProps {
  /** Placement for the click event, e.g. "pricing" or "compare". */
  medium: string;
  /** Page for the click event, e.g. "pricing" or "compare_pingdom". */
  campaign: string;
  /** The tool the visitor leaves, when the page is about one. */
  tool?: string;
  /** True for tools that watch cron jobs: those need a new address in each script. */
  cronJobs?: boolean;
  className?: string;
}

/** Short version of /switch, for the pages where people weigh a move. */
export function MoveOffer({ medium, campaign, tool, cronJobs, className }: MoveOfferProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-6",
        className
      )}
    >
      <div className="flex-1">
        <h2 className="text-xl sm:text-2xl font-bold mb-2">
          {tool ? `Coming from ${tool}? I'll set it up for you` : "Many sites to move? I'll set them up for you"}
        </h2>
        <p className="text-foreground/70 text-sm sm:text-base leading-relaxed">
          {cronJobs
            ? "Send me a list of your jobs and how often each one runs. I make a check for each on your account, and you put the new addresses in your scripts. "
            : "Send me your list of sites and I add them to your account. "}
          It costs nothing, on any plan, also Free. I&apos;m Morten, and I make exit1.dev.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 flex-shrink-0">
        <Button
          asChild
          className="rounded-full px-6 py-5 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90"
        >
          <SwitchMailLink medium={medium} campaign={campaign} tool={tool}>
            <Mail className="mr-2 w-4 h-4" />
            Mail me your list
          </SwitchMailLink>
        </Button>
        <Button
          asChild
          variant="outline"
          className="rounded-full px-6 py-5 font-semibold border-foreground/20 hover:bg-foreground/5"
        >
          <Link href="/switch">How it works</Link>
        </Button>
      </div>
    </div>
  );
}
