import React from "react";
import { buildSwitchMailto } from "@/lib/switchMail";

type SwitchMailLinkProps = Omit<React.ComponentProps<"a">, "href"> & {
  /** Where the link sits, e.g. "pricing". Same meaning as `medium` in buildSignupUrl. */
  medium: string;
  /** Page or tool, e.g. "compare_pingdom". Same meaning as `campaign` in buildSignupUrl. */
  campaign: string;
  /** Name of the tool the visitor leaves, when the page knows it. */
  tool?: string;
};

/**
 * Mail link for the moving offer. The data attributes are read by the click
 * listener in DeferredAnalytics, which sends the `switch_mail_click` event.
 */
export function SwitchMailLink({ medium, campaign, tool, ...props }: SwitchMailLinkProps) {
  return (
    <a
      href={buildSwitchMailto(tool)}
      data-switch-mail={medium}
      data-switch-campaign={campaign}
      {...props}
    />
  );
}
