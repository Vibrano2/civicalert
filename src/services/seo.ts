/**
 * SEO seams: canonical origin + noindex policy.
 *
 * Production canonical defaults to https://civicalert.site and can be
 * overridden at build time with VITE_SITE_URL. Preview builds must set
 * VITE_NOINDEX=true so the preview is never indexed; the production
 * build leaves it unset. Private routes are always noindex.
 *
 * NOTE (FAQ schema): no real FAQ question/answer content exists on any
 * page (checked 2026-12-26), so no FAQPage structured data is emitted.
 * Add it only alongside a visible FAQ section with the same Q&A.
 */

export const DEFAULT_SITE_URL = 'https://civicalert.site';

export const PRIVATE_ROUTE_PREFIXES = [
  '/login',
  '/register',
  '/my-reports',
  '/moderation',
  '/agency',
  '/admin',
  '/notifications',
  '/track',
] as const;

export function siteUrl(): string {
  const raw = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').trim().replace(/\/$/, '');
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return DEFAULT_SITE_URL;
    return `${url.origin}${url.pathname.replace(/\/$/, '')}`;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function isGlobalNoindex(): boolean {
  const raw = ((import.meta.env.VITE_NOINDEX as string | undefined) ?? '').trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes';
}

export function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function shouldNoindex(pathname: string): boolean {
  return isGlobalNoindex() || isPrivateRoute(pathname);
}

/** Canonical URL for a route: origin + pathname only, query stripped. */
export function canonicalUrl(pathname: string): string {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${siteUrl()}${path}`;
}

/** Upsert the robots meta tag for the current route. */
export function applyRobotsMeta(pathname: string, doc: Document = document): string {
  const content = shouldNoindex(pathname) ? 'noindex, nofollow' : 'index, follow';
  let meta = doc.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!meta) {
    meta = doc.createElement('meta');
    meta.setAttribute('name', 'robots');
    doc.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
  return content;
}
