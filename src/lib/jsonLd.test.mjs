// Run with: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { serializeJsonLd } from "./jsonLd.ts";

test("a value containing </script> cannot close the tag", () => {
  const data = { name: 'x</script><script>alert(1)</script>', url: "https://example.com/?a=<b>" };
  const out = serializeJsonLd(data);
  assert.ok(!out.includes("<"), "no raw < may remain");
  assert.ok(!out.toLowerCase().includes("</script"));
  assert.ok(out.includes("\\u003c/script>"));
  // Still the same data for a JSON parser.
  assert.deepEqual(JSON.parse(out), data);
});
