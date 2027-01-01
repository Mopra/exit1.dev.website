import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SwitchMailLink } from "@/components/SwitchMailLink";
import { buildSignupUrl } from "@/lib/cta";
import { cn } from "@/lib/utils";

interface MoveBlockProps {
  /** Placement for the click events, e.g. "pricing_move". */
  medium: string;
  /** Page for the click events, e.g. "pricing". */
  campaign: string;
  title?: string;
  className?: string;
}

const inlineLink =
  "text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors";

/**
 * "You can bring your whole list", for pages where people with many sites decide.
 * Checked against src/lib/site-list.ts and uptimerobot-import.ts in the app repo.
 * The comparison pages use MoveOffer, which leads with the mail instead.
 */
export function MoveBlock({
  medium,
  campaign,
  title = "Moving from another tool? Bring your whole list",
  className,
}: MoveBlockProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-8 md:gap-12 text-pretty",
        className
      )}
    >
      <div className="flex-1">
        <h2 className="text-xl sm:text-2xl font-bold mb-3">{title}</h2>
        <p className="text-foreground/70 text-sm sm:text-base leading-relaxed">
          Paste all your sites when you sign up, straight from a sheet if you like. 50 sites are added in
          less than a minute.
        </p>
        <p className="mt-3 text-foreground/70 text-sm sm:text-base leading-relaxed">
          On UptimeRobot?{" "}
          <Link href="/switch/uptimerobot" className={inlineLink}>
            See what comes along
          </Link>
          . No time?{" "}
          <SwitchMailLink medium={medium} campaign={campaign} className={inlineLink}>
            Mail me the list
          </SwitchMailLink>{" "}
          and I set it up, free. I&apos;m Morten, and I make exit1.dev.
        </p>
      </div>
      <Button
        asChild
        className="w-full md:w-auto flex-shrink-0 rounded-full px-6 has-[>svg]:px-6 py-5 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90"
      >
        <a href={buildSignupUrl({ campaign, medium })}>
          Create a free account
          <ArrowRight className="w-4 h-4" />
        </a>
      </Button>
    </div>
  );
}
