---
title: "Turning exit1.dev Logs into Warehouse-Ready Data"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Get exit1.dev monitoring logs into your data warehouse. API on every plan, bulk CSV export on Pro."
date: "2025-02-19"
updated: "2027-01-02"
metaDescription: "Get exit1.dev monitoring logs into your data warehouse. Use the API on every plan, or the bulk CSV export on Pro."
---

# Turning exit1.dev Logs into Warehouse-Ready Data

Monitoring data belongs in your warehouse, not in a vendor’s walled garden. exit1.dev makes it painless to export logs and analytics so you can build your own dashboards without paying for yet another tool.

## What you get for free

- Logs with time, status, status code, response time and error details. We store every status change and failed check, plus about one sample an hour while the site is up.
- Uptime and response-time analytics for each monitor.
- API access to all of it, with one API key.
- 60 days of retention on Free, 90 days on Indie, a year on Nano and three years on Pro, so you can export before anything rolls off.

## Export paths

### CSV/Excel download

From the Logs screen, filter by monitor, timeframe, or status. Then press Export Logs. You get every row that matches, up to 10,000, as CSV or Excel, with the region that ran the check. It works on every plan. Hand it to finance, ops, or whoever needs a spreadsheet.

Need all your checks at once? Pro ($24/month) has a bulk export on the Checks page. It gives you one CSV, with up to 90 days of history.

### API access

Prefer automation? The API is part of every plan. Use it to pull logs in batches. Paginate through results and load them into BigQuery, Snowflake, or Redshift.

### Scheduled jobs

Set a cron job or serverless function to export daily or hourly. Keep it inside the [API rate limits](https://docs.exit1.dev/api-reference/rate-limits), which rise with your plan.

## Warehouse loading tips

- Store raw logs in object storage (S3, GCS) first.
- Use lightweight transforms (dbt, SQL scripts) to aggregate by monitor and status.
- Do not work out uptime by counting rows, because healthy checks are stored only about once an hour. Use the time between status changes, or the uptime figures from the API.
- Join with incident tickets or business metrics to show impact.

## Dashboards without upsells

Once the data is in your warehouse, use whatever BI tool you already pay for. Power BI, Looker Studio and Metabase all work. exit1.dev doesn’t lock you in.

## FAQs

### Do exports cost extra?

No, not for the API or for Export Logs on the Logs page. Both are on every plan, Free included. The bulk CSV export is part of Pro.

### How fast is the API?

A history request returns up to 200 records. On Free you can make one history request per minute, on Indie 5, on Nano 10 and on Pro 20. There is also a daily quota for how many days of history you read.

### Can I filter by folder or status?

Yes. Both the UI export and the API let you filter by status and time window. In the app, the check picker is grouped by folder. The API gives history for one check at a time, and its check list can be filtered with `folder`. History records from the API do not carry the region, but the export from the Logs page does.

### Is there a retention limit?

Yes. History is kept for 60 days on Free, 90 days on Indie, a year on Nano and three years on Pro. Export it before then if you need it longer.

