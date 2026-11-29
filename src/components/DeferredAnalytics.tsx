'use client';

import { useEffect } from 'react';
import Clarity from '@microsoft/clarity';
import { isAppSignupUrl, parseCtaParams, trackSignupClick } from '@/lib/analytics';
import { isAutomatedClient } from '@/lib/isAutomatedClient';
import { consentFrom, effectiveConsent, isConsentRegion } from '@/lib/consentMode';
import { hasConsent } from '@/lib/cookieUtils';
import { CONSENT_EVENT } from '@/hooks/useCookieConsent';

const GA_ID = 'G-TW8WXE2TZP';
const META_PIXEL_ID = '1282482619958596';
const CLARITY_PROJECT_ID = 'sn0wwajt10';

// Tags load on the visitor's first interaction (scroll, tap, key) or after
// this fallback so non-interacting visitors are still counted. Anything
// earlier (including `lazyOnload`/idle callbacks) executes inside the
// Lighthouse TBT window on throttled mobile and tanks the score.
const FALLBACK_DELAY_MS = 12_000;

const injectExternal = (src: string) => {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
};

const injectInline = (code: string) => {
  const s = document.createElement('script');
  s.textContent = code;
  document.head.appendChild(s);
};

let loaded = false;

function loadThirdParties() {
  if (loaded) return;

  // Headless browsers hit this site in bursts and sit on the page long enough
  // to trip the fallback below, so without this gate each burst arrives in GA4
  // as a few hundred zero-conversion sessions. `loaded` stays false: the check
  // is deterministic per page, so re-running it on a later trigger is free and
  // keeps the flag meaning what it says.
  if (isAutomatedClient()) return;

  loaded = true;

  // Google consent mode v2. Synchronously: define gtag so the signup click
  // queues behind the config, and set the safest default (denied, or the saved
  // banner choice). Once the region is known, a visitor outside the EU/EEA/UK/CH
  // with no saved choice is moved to granted by a consent update. The banner
  // calls gtag('consent','update') for any later choice.
  const saved = hasConsent();
  const initial = saved ? effectiveConsent(true) : consentFrom(false, false);

  // No Google Tag Manager: the GTM-TPFBP3W4 container is empty (no tags), and
  // loading it cost 330 KB of script for nothing. Re-add it only with tags.

  // Google Analytics 4. `linker.domains` enables cross-domain measurement so a
  // visitor who clicks through to app.exit1.dev stays in the same GA4 session
  // (gtag auto-decorates outbound links to these hosts with the _gl param).
  injectExternal(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
  injectInline(
    `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',${JSON.stringify(
      { ...initial, wait_for_update: 500 }
    )});gtag('js',new Date());gtag('config','${GA_ID}',{linker:{domains:['exit1.dev','app.exit1.dev']}});`
  );

  void isConsentRegion().then((inConsentRegion) => {
    const consent = effectiveConsent(inConsentRegion);
    if (!hasConsent() && !inConsentRegion) window.gtag('consent', 'update', consent);
    startRest(inConsentRegion);
  });
}

let pixelStarted = false;
let clarityStarted = false;

function startRest(inConsentRegion: boolean) {
  // Meta Pixel and Clarity set their own cookies, so they start only once the
  // visitor has granted marketing / analytics, now or later via the banner.
  const check = () => {
    const c = effectiveConsent(inConsentRegion);
    if (!pixelStarted && c.ad_storage === 'granted') {
      pixelStarted = true;
      startMetaPixel();
    }
    if (!clarityStarted && c.analytics_storage === 'granted') {
      clarityStarted = true;
      Clarity.init(CLARITY_PROJECT_ID);
    }
  };
  check();
  window.addEventListener(CONSENT_EVENT, check);
}

function startMetaPixel() {
  // Meta Pixel. `autoConfig` off stops the pixel from pulling its automatic
  // events config, a script that scans the DOM and hooks every button and form.
  // That scan was a ~500 ms main-thread task on a throttled phone, landing
  // right as visitors tapped "Check" on the tool pages, and was most of the
  // field INP failure. We only send PageView, which needs none of it.
  injectInline(
    `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('set','autoConfig',false,'${META_PIXEL_ID}');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`
  );
}

const TRIGGER_EVENTS: (keyof WindowEventMap)[] = [
  'pointerdown',
  'keydown',
  'touchstart',
  'wheel',
  'scroll',
];

export default function DeferredAnalytics() {
  useEffect(() => {
    // Conversion tracking: fire a GA4 sign_up_click whenever a visitor clicks a
    // CTA into the app. Kept for the component's lifetime so the click is caught
    // whenever it happens, not torn down with the one-shot load triggers below.
    const onSignupClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest?.('a');
      const href = anchor?.getAttribute('href');
      if (!href || !isAppSignupUrl(href)) return;
      // A click is itself an interaction, so the triggers below also fire; load
      // the tags first so the event queues after gtag('config'), not before it.
      loadThirdParties();
      trackSignupClick(parseCtaParams(href));
    };
    document.addEventListener('click', onSignupClick, true);

    // Load third-party tags on the first interaction, or after the fallback.
    let triggerCleanup = () => {};
    if (!loaded) {
      const cleanup = () => {
        window.clearTimeout(timer);
        TRIGGER_EVENTS.forEach((e) => window.removeEventListener(e, fire));
      };
      const fire = () => {
        cleanup();
        // Out of the input event: running inside it adds the inline tags and
        // Clarity's setup to that interaction's INP. A timeout after the next
        // frame lets the browser paint the response to the tap first.
        requestAnimationFrame(() => setTimeout(loadThirdParties, 0));
      };
      const timer = window.setTimeout(fire, FALLBACK_DELAY_MS);
      TRIGGER_EVENTS.forEach((e) =>
        window.addEventListener(e, fire, { passive: true })
      );
      triggerCleanup = cleanup;
    }

    return () => {
      triggerCleanup();
      document.removeEventListener('click', onSignupClick, true);
    };
  }, []);

  return null;
}
