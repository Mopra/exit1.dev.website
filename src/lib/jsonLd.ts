/**
 * JSON for a <script type="application/ld+json"> block.
 *
 * "<" is written as the JSON escape backslash-u003c (six characters), so a value
 * containing "</script>" cannot close the tag and inject markup. A JSON parser
 * reads the escape back as "<", so the data is unchanged.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value, null, 2).replace(/</g, "\\u003c");
}
