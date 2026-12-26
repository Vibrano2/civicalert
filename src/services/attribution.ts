/**
 * First-touch UTM attribution, consent-aware.
 *
 * Nothing is stored before a consent choice, and nothing is stored at
 * all under Global Privacy Control or after a rejection. Only sanitized
 * utm_* values plus the landing path (no query string) and referrer
 * origin+path (no query string) are kept, first-touch wins.
 */
import { getEffectiveConsent, hasGlobalPrivacyControl } from './consent';

export interface Attribution {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  landingPath: string;
  referrer?: string;
  capturedAt: string;
}

export const ATTRIBUTION_STORAGE_KEY = 'civicalert_attribution_v1';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

function sanitizeValue(value: string | null): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim().slice(0, 100);
  // Plain campaign tokens only: letters, digits and a few separators.
  if (!cleaned || !/^[\w .\-+/]+$/.test(cleaned)) return undefined;
  return cleaned;
}

function sanitizeReferrer(referrer: string): string | undefined {
  if (!referrer) return undefined;
  try {
    const url = new URL(referrer);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return `${url.origin}${url.pathname}`.slice(0, 200);
  } catch {
    return undefined;
  }
}

function attributionAllowed(): boolean {
  if (hasGlobalPrivacyControl()) return false;
  const choice = getEffectiveConsent();
  return !!choice && (choice.analytics || choice.marketing);
}

export function clearAttribution(): void {
  try {
    window.localStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Capture first-touch attribution from the current URL. Returns the
 * stored attribution, or null when consent does not allow storing or
 * the landing URL carried no UTM parameters. Safe to call on every
 * route change and again after a consent choice is made.
 */
export function captureAttribution(
  href: string = typeof window !== 'undefined' ? window.location.href : '',
  referrer: string = typeof document !== 'undefined' ? document.referrer : ''
): Attribution | null {
  if (!attributionAllowed()) {
    // Rejected / GPC: make sure nothing from an earlier state survives.
    if (getEffectiveConsent() || hasGlobalPrivacyControl()) clearAttribution();
    return null;
  }
  const existing = getAttribution();
  if (existing) return existing;
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const attribution: Attribution = {
    landingPath: url.pathname.slice(0, 200) || '/',
    capturedAt: new Date().toISOString(),
  };
  let hasUtm = false;
  for (const key of UTM_KEYS) {
    const value = sanitizeValue(url.searchParams.get(key));
    if (value) {
      attribution[key] = value;
      hasUtm = true;
    }
  }
  if (!hasUtm) return null;
  const cleanReferrer = sanitizeReferrer(referrer);
  if (cleanReferrer) attribution.referrer = cleanReferrer;
  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(attribution));
  } catch {
    return attribution;
  }
  return attribution;
}

/** Stored attribution for the register payload; null unless consented. */
export function getAttribution(): Attribution | null {
  if (!attributionAllowed()) return null;
  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Attribution;
    if (!parsed || typeof parsed.landingPath !== 'string') return null;
    const clean: Attribution = {
      landingPath: parsed.landingPath.slice(0, 200),
      capturedAt: typeof parsed.capturedAt === 'string' ? parsed.capturedAt : '',
    };
    for (const key of UTM_KEYS) {
      const value = sanitizeValue(typeof parsed[key] === 'string' ? parsed[key] : null);
      if (value) clean[key] = value;
    }
    const referrer = sanitizeReferrer(typeof parsed.referrer === 'string' ? parsed.referrer : '');
    if (referrer) clean.referrer = referrer;
    return clean;
  } catch {
    return null;
  }
}
