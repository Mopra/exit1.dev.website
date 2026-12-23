// The "I move your monitors for you" mail link (/switch, /pricing, /compare).

export const SWITCH_EMAIL = "connect@exit1.dev";

/** The mail the visitor starts from. Shown on /switch too, for people without a mail app. */
export function switchMailTemplate(tool?: string): string {
  return [
    "Hi Morten,",
    "",
    "Please move my monitors to exit1.dev.",
    "",
    `The tool I leave: ${tool ?? ""}`.trimEnd(),
    "The email address on my exit1.dev account:",
    "How often to check:",
    "",
    "My sites (one per line: address, name):",
    "",
  ].join("\n");
}

/** mailto link with the subject and template filled in. */
export function buildSwitchMailto(tool?: string): string {
  const subject = tool ? `Move me from ${tool} to exit1.dev` : "Move my monitors to exit1.dev";
  // encodeURIComponent, not URLSearchParams: mail apps show a "+" as a plus.
  // CRLF is the line break RFC 6068 asks for.
  const body = switchMailTemplate(tool).replace(/\n/g, "\r\n");
  return `mailto:${SWITCH_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
