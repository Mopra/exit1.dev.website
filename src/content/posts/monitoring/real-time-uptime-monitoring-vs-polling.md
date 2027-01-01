---
title: "What a Live Uptime Chart Looks Like When Checks Are Streamed"
author: "Morten Pradsgaard"
category: "monitoring"
date: "2026-05-22"
updated: "2027-01-02"
excerpt: "Many dashboards refresh on a timer. Ours gets each check result over a WebSocket. What the difference means, and how to see which kind your own tool is."
readTime: "6 min read"
metaDescription: "Real-time can mean a page that refreshes on a timer, or a stream of check results. How the two differ, when it matters, and how to test your own uptime tool."
---

# What a Live Uptime Chart Looks Like When Checks Are Streamed

Open an uptime tool's marketing site and you'll often see the same word: **real-time**. Live. Instant. Second-by-second.

It can mean two things. Many dashboards ask their own API for news on a timer and draw the page again. Ours gets each check result over a WebSocket, when the check is done.

## What "real-time" usually means

Every uptime tool runs probes on some interval: 30s, 1 min, 5 min. That's the **detection** interval. It's the floor on how fast the system *could* know something went down.

But what you see in the dashboard is gated by a second thing: how often the **UI** refreshes. If the page works on a timer, you don't see a finished check until the next refresh.

The detection interval is easy to compare. These are the fastest checks each tool sells:

| Tool | Fastest check interval |
|---|---|
| [Pingdom](/compare/pingdom) | 60s |
| [UptimeRobot](/compare/uptimerobot) | 15s (Scale), 30s (Team), 60s (Solo), 5 min (Free) |
| [Better Stack](/compare/better-stack) | 30s |
| [Checkly](/compare/checkly) | 1s (Enterprise), 30s (Team) |
| [Hyperping](/compare/hyperping) | 20s (Business) |
| [StatusCake](/compare/statuscake) | 30s (Business) |
| exit1.dev | 15s (Pro), 30s (Nano), 1 min (Indie), 5 min (Free) |

How each dashboard refreshes is not on their public pages, so we don't claim to know. You can see it yourself: open the network tab in your browser while the dashboard is open. A request that repeats every so many seconds is a poll. One open WebSocket with messages coming in is a stream.

With a poll, the lag is the refresh interval *on top of* the detection interval.

## Why polling is so common

It's simple. Polling needs nothing the rest of the web app doesn't already have: an HTTP endpoint, an auth header, a `setInterval`. WebSockets need a separate gateway, a separate auth plane, and a different mental model for the frontend (state from a push, not from a fetch).

For a dashboard that mostly shows aggregates ("uptime 99.94% this month", "average response 187ms"), polling is fine. The number doesn't change every probe.

It stops being fine the moment you're staring at a chart during an incident.

## When polling actually hurts

You deployed at 14:03. By 14:04 your API's p95 latency has tripled. Nothing is *down*, exactly. The response times are just bad.

Take a tool that checks every 30 seconds, with a dashboard that refreshes every 30 seconds. You find out when:

1. The next probe runs (up to 30s after deploy)
2. The next dashboard refresh fires (up to another 30s)
3. The chart draws it, sometimes as an average over several minutes that hides the spike

That's up to a minute of lag, and an averaged chart can smooth away the very signal you were trying to see.

A streamed-probe dashboard shows you the individual probe with its phase breakdown (DNS time, TCP connect, TLS handshake, TTFB) when it lands. No aggregation. No refresh timer. The spike is visible because it's *the next dot on the chart*.

## What actually live looks like

Exit1.dev's [Live Checks page](/live-checks) takes a different route. Probes run on dedicated VPS workers in Frankfurt and Boston with a 500ms dispatcher tick. When a probe completes, the result (about 300 bytes) is pushed to a region-local WebSocket gateway and fanned out to subscribed clients.

A finished check normally shows on the chart within about a second.

What you see:

- A canvas-rendered scrolling chart that tweens smoothly as the live tip advances
- A particle trail streaming backward from the live tip in real-time mode
- Toggle between Total and **Phases**, which stacks DNS → Connect → TLS → TTFB for every probe
- Probes auto-classified against the visible window's median: amber for ≥2× (elevated), red for ≥3× (spike)
- A raw probe table beside the chart, newest first, new rows flashing green for 900ms
- Click any row to highlight the corresponding chart point, and the other way around
- Drag-to-zoom on the chart; double-click to zoom back out
- Export the last 5 minutes to 24 hours, or everything loaded, as CSV or JSON with phase timings included

No polling. No "refreshing in 28 seconds." Just the actual probe stream.

## How is this not just a polling-with-extra-steps story

A few things distinguish a real stream from a fast poll:

- **Short way from probe to chart.** A result is sent when the check is done. A poll every 5 seconds can still be 5 seconds late.
- **No client-side timer.** A poll-based UI re-renders on its own clock, not on probe completion. A stream-based UI re-renders on probe completion.
- **Single events.** Polling typically returns "everything since the last poll." A stream delivers each result on its own, so a spike is not averaged away before it reaches the chart.
- **Replay buffer on reconnect.** Drop your Wi-Fi for 90 seconds and a simple polled UI just resumes polling, and may miss what happened in between. Ours replays what you missed from a buffer on the server that holds the last 5 minutes.

## When polling is still the right call

Most of the dashboard doesn't need to be live. Folder lists, settings pages, billing, the monthly uptime report: loading them when you open the page is fine.

Streaming is the right call for **one** view: the per-check detail page during an incident or a deploy. That's the moment when you're staring at the chart waiting for the next probe to land.

## What to ask your current tool

Before believing a "real-time" claim, ours included, ask:

1. What's the **detection** interval (probe frequency)?
2. What's the **dashboard refresh** interval?
3. Does the chart re-aggregate over a window, or does it plot individual probes?
4. Are per-stage phase timings (DNS / Connect / TLS / TTFB) captured on every probe or sampled?
5. If I drop the connection for a minute, do I get the missing events on reconnect?

If the answers are "30s + 30s, aggregated, sampled, no", you're most likely polling. That's fine for the index page. It's the wrong default for the page you stare at when something is wrong.

## See it live

[Open a check on the Live page](/live-checks) and watch probes paint as they finish. The first time you see DNS, Connect, TLS, and TTFB shift around in real time during a deploy, the polled refresh model starts to feel old.

## Related reading

- [WebSockets vs Polling for Monitoring Dashboards](/blog/websockets-vs-polling-monitoring-dashboards)
- [How to Watch DNS, TCP, TLS and TTFB Change in Real Time While Debugging a Slow Endpoint](/blog/watch-ttfb-dns-tls-real-time)
- [1-Min vs 5-Min Monitoring: Speed Matters](/blog/real-time-vs-5-minute-monitoring)
- [Best Free Uptime Monitoring Tools](/blog/best-free-uptime-monitoring-tools)
