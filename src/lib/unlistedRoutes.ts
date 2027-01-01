/**
 * Routes that have a `page.tsx` but must never be listed: not in sitemap.xml
 * (src/app/sitemap.ts) and not on the human /site-map page.
 *
 * Both scan the filesystem for every `page.tsx`, which also finds redirect stubs
 * and internal pages. A sitemap full of 301s and off-site bounces wastes crawl
 * budget and tells Google the file is unmaintained.
 *
 * When adding a `redirect()` stub, an internal-only route or a page with
 * `robots: { index: false }`, add it here.
 */
export const UNLISTED_ROUTES: ReadonlySet<string> = new Set<string>([
  // Redirect stubs: the real 301 lives in next.config.js. Listing the source
  // URL asks Google to crawl a page whose only job is to point elsewhere.
  '/real-time-monitoring', // -> /live-checks
  '/install', // -> /getting-started
  '/product/alerting', // -> /alerting
  '/product/analytics', // -> /analytics
  '/product/global', // -> /global-monitoring
  '/product/monitoring', // -> /live-checks
  '/product/ssl-monitoring', // -> /ssl-monitoring

  // Off-site bounces into the app. Nothing to index, and they leak crawl
  // budget to a host we don't control.
  '/dashboard',
  '/signin',
  '/signup',

  // Internal-only routes. All carry `robots: { index: false }`.
  '/badge-lab', // component sandbox
  '/home-next', // homepage draft
  '/ai', // kickbacks.ai campaign landing page, /mcp is the indexed equivalent
  '/follow', // where the confirm and unsubscribe links in follow mails land
]);
