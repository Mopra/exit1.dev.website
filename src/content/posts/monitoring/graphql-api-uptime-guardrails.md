---
title: "GraphQL and API Uptime Guardrails"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Keep GraphQL and REST APIs honest with exit1.dev. Validate JSON payloads, send auth headers, and watch response times without paying for enterprise observability."
date: "2025-02-18"
updated: "2027-01-02"
metaDescription: "Monitor GraphQL and REST APIs using exit1.dev's free uptime monitor. Add JSON path checks, headers, and auth to keep services reliable."
---

# GraphQL and API Uptime Guardrails

APIs don’t fail politely. They return partial data, stale caches, or 200 OK with garbage inside. exit1.dev keeps your GraphQL and REST endpoints honest with real validation and zero upsells.

## Monitor more than status codes

Status 200 means nothing if the payload is broken. exit1.dev lets you:

- Add custom headers (auth tokens, API keys, versioning).
- Validate JSON responses with JSONPath.
- Require or forbid words in the body, for HTML or plaintext endpoints.
- Track the response time of every check.

All of that lives in the free tier. Try our [free API status checker](/tools/api-status-checker) to test any endpoint right now.

## GraphQL specifics

GraphQL returns a 200 even when there are errors. Create an **API** check with method `POST` and send a small query as the request body:

```json
{
  "query": "{ healthcheck { status version } }"
}
```

Add a JSONPath rule: `$.data.healthcheck.status` equals `OK`. Then put `"errors"` under **Must not contain**, so an answer with an errors list counts as down. If the resolver fails, the check does too.

## REST APIs

For REST endpoints, validate:

- Expected status codes.
- JSON fields: `$.status` equals `ready`, or `$.queue.depth` less than 1000.
- Words that must be in the body, or must not. Pick one near the end of the answer to catch a cut-off payload.
- Response time. Set a limit, and a slower answer counts as down.

exit1.dev does not check the size of the response or its headers. For a redirect there is a separate check type that looks at where it points.

## Auth and headers

Need a bearer token, an API key or basic auth? Add it as a request header on the check. The value is fixed and goes out the same every time, so signatures that must be worked out for each request do not work. Use a key with as few rights as possible, and change it whenever you like.

## External validation

Monitor your APIs from outside your own infrastructure. Checking from independent servers in Frankfurt and Boston lets you catch issues that internal health checks can miss, such as DNS failures, CDN misconfigurations, or network routing problems.

## Combine with logs and analytics

exit1.dev stores a log entry at every status change, at every failure and about once an hour while the API is up. Save up to 10,000 of them at a time as CSV on any plan, read them over the API, or use the bulk CSV export on Pro. Reports show uptime, response times and trends. Uptime is worked out from time, not from the number of log entries, so you can use it for SLOs.

## FAQs

### Can I monitor GraphQL mutations?

Yes. Send POST requests with variables. The check runs again and again, so only use a mutation that is safe to repeat. Validate the response payload and make sure side effects completed by checking downstream monitors.

### Do you support custom request bodies?

Yes, with `POST`, `PUT` and `PATCH`. API checks send JSON, up to 65,536 characters.

### How often can I run checks?

Every 5 minutes on Free, every minute on Indie ($4/month), every 30 seconds on Nano and every 15 seconds on Pro.

### Can I chain monitors?

Use webhooks to trigger follow-up checks or workflows. For example, if a GraphQL mutation fails, call an automation that replays the request or creates an incident ticket.

