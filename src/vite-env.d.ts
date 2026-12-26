/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** CivicAlert API origin, e.g. https://api.civicalert.site. Unset = staff tools honestly unavailable. */
  readonly VITE_API_BASE_URL?: string;
}
