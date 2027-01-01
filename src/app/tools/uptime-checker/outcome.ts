// What the uptime checker calls a result. One request from one server is not
// proof that a site is down for everybody, so the words say where we looked.
export interface OutcomeInput {
  isUp: boolean;
  statusCode: number;
  certificateInvalid: boolean;
}

export interface Outcome {
  banner: string;
  pill: string;
  /** Follows the host name: "example.com is up right now". */
  headline: string;
  /** Shown under the banner when the result needs explaining. */
  note?: string;
}

export function describeOutcome({ isUp, statusCode, certificateInvalid }: OutcomeInput): Outcome {
  if (isUp) return { banner: "Website is Up", pill: "Online", headline: "is up right now" };
  if (statusCode === 0 && certificateInvalid) {
    return {
      banner: "Certificate Problem",
      pill: "Blocked by browsers",
      headline: "has a certificate browsers reject",
      note: "The server answers, but visitors get a security warning instead of the site.",
    };
  }
  if (statusCode === 401 || statusCode === 403 || statusCode === 429) {
    return {
      banner: "The Site Refused Our Request",
      pill: `HTTP ${statusCode}`,
      headline: `answers our server with ${statusCode}`,
      note: "The server is running. It may need a login, or block requests from data centers, and still work in your browser.",
    };
  }
  if (statusCode >= 400 && statusCode < 500) {
    return {
      banner: `The Page Answers With ${statusCode}`,
      pill: `HTTP ${statusCode}`,
      headline: `answers our server with ${statusCode}`,
      note: "The server is running, but this page does not load. Check the address.",
    };
  }
  if (statusCode >= 500) {
    return {
      banner: "Website is Down From Our Server",
      pill: "Offline",
      headline: `answers our server with an error (${statusCode})`,
      note: "A server error like this usually hits all visitors.",
    };
  }
  return {
    banner: "Website is Down From Our Server",
    pill: "No answer",
    headline: "does not answer our server",
    note: "It is most likely down for other visitors too. Some sites block requests from data centers, so try it in your browser as well.",
  };
}
