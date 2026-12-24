---
title: "We tested 100 web agencies. 28 had a site with a problem."
seoTitle: "100 Web Agencies Tested: 28 Had a Site With a Problem"
author: "Morten Pradsgaard"
category: "monitoring"
date: "2026-12-24"
excerpt: "On their own site or on a client site from their portfolio. The most common fault was an address that works with www and fails without it, or the other way around."
metaDescription: "In December 2026 we tested 100 web agencies and 571 sites. 28 agencies had a real problem on their own or a client's site. Counts, method and limits."
---

# We tested 100 web agencies. 28 had a site with a problem.

On 23 December 2026 we opened the websites of 100 web agencies, and up to 5 client sites that each of them links to from its own pages. That made 571 sites.

**28 of the 100 agencies had at least one site with a real problem.** For 21 of them it was something an ordinary visitor would run into, or a certificate with less than 14 days left. For the other 7 it was smaller: the secure https address failed, but plain http still worked.

Three of the 28 had the problem on their own website. The other 25 only had it on a client's site.

We make [exit1.dev](https://exit1.dev), a tool that watches websites. So we have something to sell here, and you should read the numbers with that in mind. The method and its limits are below.

## What was wrong

| Problem | Sites | Agencies |
|---|---|---|
| Only one of the two addresses works, with www or without | 10 | 10 |
| https fails, plain http still works | 10 | 8 |
| An error page or a notice from the host instead of the site | 6 | 5 |
| Domain lapsed, suspended, or its name servers do not answer | 4 | 4 |
| Certificate has ended or belongs to another name | 4 | 3 |
| Certificate ends within 14 days | 3 | 3 |
| **Total** | **37** | **28** |

Each site is counted once. The agencies add up to more than 28 because some had more than one kind of problem.

37 of 571 sites is about 6 in 100. Most client sites were fine. But an agency has many of them, so the chance that at least one has a fault grows with every site it hands over.

Most of these faults are easy to miss. The agency has the good address in its bookmarks, the page opens, and nobody types the other one.

## How we did it

1. We took web, design and marketing businesses from OpenStreetMap in the US, the UK, Canada and New Zealand. That gave 1,248 with a website, after we left out a few we had been in contact with before.
2. We read their websites with a script. 150 ask robots to stay away, so we did. 281 did not open or gave an error, often because the address on the map is old. We did not count those as findings.
3. 323 had links to other sites on the pages where they show their work. We removed by hand those that were not agencies and links that were not clients. 177 were left with at least 2 client sites.
4. From those we took the 54 that showed 10 or more pieces of work. The other 46 were the ones with the most client sites among those with a public email address.
5. We tested each agency's own site and up to 5 client sites, spread over its list. Each got one normal page visit, plus a look at the certificate, the address with and without www, and the end date of the domain.
6. We tested failures again. For sites that did not open or showed an error, we also tried 7 from a second network. **3 of those 7 opened fine there**, so we did not count them.

The 100 are 47 in the US, 29 in the UK, 18 in Canada and 6 in New Zealand.

We did not count links to sites that no longer exist, or domains that end soon. Most domains renew by themselves.

## What this does not prove

- **It is not a random sample.** We picked agencies that show many client sites and link to them. Agencies that show no links are not in it. "28 in 100" is true for these 100, not for all agencies.
- **A broken client site is not always the agency's fault.** The client may have moved to someone else, stopped paying or closed the business. We could not see who looks after the site today.
- **It was one evening.** Some sites may have been fixed the next day, and others may have broken since.
- **5 sites are not all sites.** An agency without a finding may still have a broken site we did not open.
- **Some links may not be clients.** A script found them and we cleaned the list by hand. A few of the 100 also run a website platform for one trade, such as schools, and are not classic agencies.

We first posted this result as 27 agencies. When we went through the data again for this page, we found one more with a small https fault that had been left out. It failed again on 24 December, from two networks. So the number is 28.

We do not say which agencies or sites it was, and we will not publish the list.

## Five things to check in ten minutes

1. **Type each address both ways**, with www and without, and with https:// in front. Use a private window, so your browser does not help you.
2. **Read the page.** A "website expired" notice also loads quickly.
3. **Look at the certificate.** Click the icon left of the address and find the end date. If it renews by itself and has under two weeks left, find out why it has not renewed.
4. **Look up the domain** on [lookup.icann.org](https://lookup.icann.org). Note the end date, and ask the client whose card pays for it.
5. **Click every link in your own portfolio.** Take away the dead ones. New clients click them too.

You can do most of this in one go with our free [client site checker](https://exit1.dev/tools/client-site-checker). Paste your portfolio page and it shows which sites fail. No account needed. It is one look from one place, so open a site yourself before you call the client.

## Use the numbers

You may quote the numbers and the table. Please link to this page, so people can read the limits too. Questions about the method go to [connect@exit1.dev](mailto:connect@exit1.dev).

The list of businesses came from OpenStreetMap: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).
