/**
 * Consent manager (30-point launch checklist, web portion).
 *
 * Nothing non-essential loads or is stored before a choice: Google
 * (Consent Mode v2) and Meta tags are env-gated (VITE_GOOGLE_ADS_ID /
 * VITE_META_PIXEL_ID, both unset by default, no IDs invented here) and
 * are injected only after the matching consent is granted. A Global
 * Privacy Control signal (navigator.globalPrivacyControl) auto-rejects
 * analytics + marketing and overrides any stored choice.
 */

export interface ConsentChoice {
  analytics: boolean;
  marketing: boolean;
  decidedAt: string;
  source: 'banner' | 'manage' | 'gpc';
}

export const CONSENT_STORAGE_KEY = 'civicalert_consent_v1';
export const CONSENT_EVENT = 'civicalert:consent';
export const OPEN_CONSENT_EVENT = 'civicalert:open-consent';

declare global {
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; loaded?: boolean; version?: string };
    _fbq?: unknown;
  }
}

export function hasGlobalPrivacyControl(): boolean {
  try {
    return typeof navigator !== 'undefined' && navigator.globalPrivacyControl === true;
  } catch {
    return false;
  }
}

export function getStoredConsent(): ConsentChoice | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentChoice>;
    if (typeof parsed.analytics !== 'boolean' || typeof parsed.marketing !== 'boolean') return null;
    return {
      analytics: parsed.analytics,
      marketing: parsed.marketing,
      decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : '',
      source: parsed.source === 'manage' || parsed.source === 'gpc' ? parsed.source : 'banner',
    };
  } catch {
    return null;
  }
}

/**
 * Effective choice: null when undecided (banner must show, nothing
 * non-essential may run); GPC always resolves to rejected.
 */
export function getEffectiveConsent(): ConsentChoice | null {
  if (hasGlobalPrivacyControl()) {
    return { analytics: false, marketing: false, decidedAt: '', source: 'gpc' };
  }
  return getStoredConsent();
}

export function hasConsent(kind: 'analytics' | 'marketing'): boolean {
  const choice = getEffectiveConsent();
  return !!choice && choice[kind];
}

export function googleAdsId(): string {
  return ((import.meta.env.VITE_GOOGLE_ADS_ID as string | undefined) ?? '').trim();
}

export function metaPixelId(): string {
  return ((import.meta.env.VITE_META_PIXEL_ID as string | undefined) ?? '').trim();
}

function injectScript(src: string, marker: string): void {
  if (document.querySelector(`script[data-civicalert-tag="${marker}"]`)) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  script.dataset.civicalertTag = marker;
  document.head.appendChild(script);
}

/**
 * Google Consent Mode v2: defaults denied, then update from the choice.
 * The gtag script itself is only injected once analytics or marketing
 * is granted AND an ID is configured.
 */
function applyGoogleConsent(choice: ConsentChoice): void {
  const id = googleAdsId();
  if (!id) return;
  if (!choice.analytics && !choice.marketing) {
    // Revocation after a previous grant: tell Consent Mode, load nothing new.
    window.gtag?.('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
    return;
  }
  window.dataLayer = window.dataLayer ?? [];
  if (!window.gtag) {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer?.push(args);
    };
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
      wait_for_update: 500,
    });
    window.gtag('js', new Date());
  }
  window.gtag('consent', 'update', {
    ad_storage: choice.marketing ? 'granted' : 'denied',
    ad_user_data: choice.marketing ? 'granted' : 'denied',
    ad_personalization: choice.marketing ? 'granted' : 'denied',
    analytics_storage: choice.analytics ? 'granted' : 'denied',
  });
  injectScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`, 'google');
  window.gtag('config', id);
}

function applyMetaConsent(choice: ConsentChoice): void {
  const id = metaPixelId();
  if (!id) return;
  if (!choice.marketing) {
    window.fbq?.('consent', 'revoke');
    return;
  }
  if (!window.fbq) {
    const fbq = ((...args: unknown[]) => {
      fbq.queue?.push(args);
    }) as NonNullable<Window['fbq']>;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    window.fbq = fbq;
    window._fbq = fbq;
  }
  injectScript('https://connect.facebook.net/en_US/fbevents.js', 'meta');
  window.fbq('consent', 'grant');
  window.fbq('init', id);
  window.fbq('track', 'PageView');
}

/** Load/update env-gated tags for a decided choice. No-op pre-consent. */
export function applyConsentTags(choice: ConsentChoice | null): void {
  if (!choice) return;
  applyGoogleConsent(choice);
  applyMetaConsent(choice);
}

export function saveConsent(
  analytics: boolean,
  marketing: boolean,
  source: 'banner' | 'manage' = 'banner'
): ConsentChoice {
  const gpc = hasGlobalPrivacyControl();
  const choice: ConsentChoice = {
    analytics: gpc ? false : analytics,
    marketing: gpc ? false : marketing,
    decidedAt: new Date().toISOString(),
    source: gpc ? 'gpc' : source,
  };
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(choice));
  } catch {
    /* storage unavailable: choice applies to this page only */
  }
  applyConsentTags(choice);
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
  return choice;
}

/** Reopen the banner/manager (footer "Privacy choices"). */
export function openConsentManager(): void {
  window.dispatchEvent(new CustomEvent(OPEN_CONSENT_EVENT));
}

/**
 * Enhanced-conversions seam: user_data is set only when marketing
 * consent is granted AND a Google Ads ID is configured. Returns whether
 * it was sent. Callers pass only data the user just gave us (e.g. the
 * email they registered with); nothing is read from storage here.
 */
export function setEnhancedConversionUserData(userData: {
  email?: string;
  phone?: string;
}): boolean {
  if (!googleAdsId() || !hasConsent('marketing') || !window.gtag) return false;
  const payload: Record<string, string> = {};
  if (userData.email?.trim()) payload.email = userData.email.trim().toLowerCase();
  if (userData.phone?.trim()) payload.phone_number = userData.phone.trim();
  if (Object.keys(payload).length === 0) return false;
  window.gtag('set', 'user_data', payload);
  return true;
}
