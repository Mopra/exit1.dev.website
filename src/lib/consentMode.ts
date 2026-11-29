import { getCookiePreferences, hasConsent } from "./cookieUtils";

// EU/EEA member states plus the UK and Switzerland, which apply the same rules.
const CONSENT_REGIONS = new Set([
  "AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT",
  "LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE",
  "IS","LI","NO","GB","CH",
]);

const EU_TIMEZONE = /^(Europe\/(?!Moscow|Minsk|Kaliningrad|Samara|Volgograd|Kirov|Astrakhan|Saratov|Ulyanovsk|Simferopol|Kyiv|Kiev|Chisinau|Istanbul)|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/;

export type ConsentValue = "granted" | "denied";

export interface ConsentState {
  analytics_storage: ConsentValue;
  ad_storage: ConsentValue;
  ad_user_data: ConsentValue;
  ad_personalization: ConsentValue;
}

export const consentFrom = (analytics: boolean, marketing: boolean): ConsentState => ({
  analytics_storage: analytics ? "granted" : "denied",
  ad_storage: marketing ? "granted" : "denied",
  ad_user_data: marketing ? "granted" : "denied",
  ad_personalization: marketing ? "granted" : "denied",
});

/** True when the visitor should start with consent denied. */
export async function isConsentRegion(): Promise<boolean> {
  try {
    const res = await fetch("/api/region", { cache: "no-store" });
    if (res.ok) {
      const { country } = (await res.json()) as { country?: string };
      if (country) return CONSENT_REGIONS.has(country.toUpperCase());
    }
  } catch {
    // fall through to the timezone guess
  }
  // No edge country (local dev, blocked request): guess from the timezone and
  // fail safe, so an unknown visitor is treated as EU.
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    return !tz || EU_TIMEZONE.test(tz) || !tz.includes("/");
  } catch {
    return true;
  }
}

/** Saved choice if the visitor answered the banner, else the regional default. */
export function effectiveConsent(inConsentRegion: boolean): ConsentState {
  if (hasConsent()) {
    const prefs = getCookiePreferences();
    if (prefs) return consentFrom(!!prefs.analytics, !!prefs.marketing);
  }
  return inConsentRegion ? consentFrom(false, false) : consentFrom(true, true);
}
