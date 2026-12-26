/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** CivicAlert API origin, e.g. https://api.civicalert.site. Unset = staff tools honestly unavailable. */
  readonly VITE_API_BASE_URL?: string;
  /** Canonical site origin. Default https://civicalert.site. */
  readonly VITE_SITE_URL?: string;
  /** "true" on preview builds so they are never indexed. Unset in production. */
  readonly VITE_NOINDEX?: string;
  /** Cloudflare Turnstile site key. Unset = widget/token seam off. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
  /** Google Ads ID for Consent Mode v2. Unset = no Google tag, ever. */
  readonly VITE_GOOGLE_ADS_ID?: string;
  /** Meta Pixel ID. Unset = no Meta pixel, ever. */
  readonly VITE_META_PIXEL_ID?: string;
}
