import React from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  getEffectiveConsent,
  hasConsent,
  saveConsent,
  setEnhancedConversionUserData,
} from '../services/consent';
import { captureAttribution, getAttribution } from '../services/attribution';
import { applyRobotsMeta, canonicalUrl, isPrivateRoute, shouldNoindex } from '../services/seo';
import { ConsentBanner } from '../components/layout/ConsentBanner';
import { Turnstile } from '../components/common/Turnstile';
import { api, setTurnstileToken } from '../services/apiClient';
import {
  reportClientError,
  resetClientErrorBeaconForTests,
  scrubClientErrorText,
} from '../services/clientErrors';

const repoFile = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

function setGpc(value: boolean | undefined) {
  Object.defineProperty(window.navigator, 'globalPrivacyControl', {
    value,
    configurable: true,
  });
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  document.head.innerHTML = '';
  setGpc(undefined);
  setTurnstileToken(null);
  delete window.gtag;
  delete window.fbq;
  window.dataLayer = undefined;
  resetClientErrorBeaconForTests();
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  setGpc(undefined);
});

describe('consent manager', () => {
  it('is undecided pre-choice and loads no tags without env IDs', () => {
    expect(getEffectiveConsent()).toBeNull();
    expect(hasConsent('marketing')).toBe(false);
    saveConsent(true, true);
    expect(getEffectiveConsent()).toMatchObject({ analytics: true, marketing: true });
    // No VITE_GOOGLE_ADS_ID / VITE_META_PIXEL_ID configured: nothing injected.
    expect(document.querySelector('script[data-civicalert-tag]')).toBeNull();
    expect(setEnhancedConversionUserData({ email: 'a@example.com' })).toBe(false);
  });

  it('GPC auto-rejects, overrides stored grant, and stores no attribution', () => {
    saveConsent(true, true);
    setGpc(true);
    expect(getEffectiveConsent()).toMatchObject({
      analytics: false,
      marketing: false,
      source: 'gpc',
    });
    expect(saveConsent(true, true)).toMatchObject({ analytics: false, marketing: false });
    expect(
      captureAttribution('https://civicalert.site/?utm_source=google&utm_medium=cpc')
    ).toBeNull();
    expect(getAttribution()).toBeNull();
    expect(localStorage.getItem('civicalert_attribution_v1')).toBeNull();
  });

  it('banner accept/reject/manage + GPC note render with 44px labelled buttons', () => {
    const { unmount } = render(
      <MemoryRouter>
        <ConsentBanner />
      </MemoryRouter>
    );
    const accept = screen.getByRole('button', { name: /accept analytics and marketing/i });
    expect(accept.className).toContain('min-h-[44px]');
    fireEvent.click(screen.getByRole('button', { name: /manage privacy choices/i }));
    expect(screen.getByLabelText(/allow analytics cookies/i)).toBeTruthy();
    expect(screen.getByLabelText(/allow marketing cookies/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /reject all non-essential/i }));
    expect(getEffectiveConsent()).toMatchObject({ analytics: false, marketing: false });
    unmount();

    localStorage.clear();
    setGpc(true);
    render(
      <MemoryRouter>
        <ConsentBanner />
      </MemoryRouter>
    );
    expect(screen.getByText(/global privacy control honoured/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /accept/i })).toBeNull();
  });

  it('loads Google Consent Mode + Meta only after consent when IDs configured', () => {
    vi.stubEnv('VITE_GOOGLE_ADS_ID', 'AW-TEST123');
    vi.stubEnv('VITE_META_PIXEL_ID', '1234567890');
    expect(document.querySelector('script[data-civicalert-tag="google"]')).toBeNull();
    saveConsent(false, false);
    expect(document.querySelector('script[data-civicalert-tag="google"]')).toBeNull();
    expect(document.querySelector('script[data-civicalert-tag="meta"]')).toBeNull();
    saveConsent(true, true, 'manage');
    expect(
      document.querySelector('script[data-civicalert-tag="google"]')?.getAttribute('src')
    ).toContain('googletagmanager.com/gtag/js?id=AW-TEST123');
    expect(document.querySelector('script[data-civicalert-tag="meta"]')).not.toBeNull();
    const consentUpdates = (window.dataLayer ?? []).filter(
      (entry) => Array.isArray(entry) && entry[0] === 'consent'
    );
    expect(JSON.stringify(consentUpdates)).toContain('granted');
    expect(setEnhancedConversionUserData({ email: 'Person@Example.com' })).toBe(true);
  });
});

describe('UTM attribution', () => {
  it('stores nothing pre-consent or after rejection', () => {
    expect(
      captureAttribution('https://civicalert.site/report?utm_source=radio')
    ).toBeNull();
    saveConsent(false, false);
    expect(
      captureAttribution('https://civicalert.site/report?utm_source=radio')
    ).toBeNull();
    expect(localStorage.getItem('civicalert_attribution_v1')).toBeNull();
  });

  it('first-touch wins, sanitized utm_* + landing/referrer without query strings', () => {
    saveConsent(true, false);
    const first = captureAttribution(
      'https://civicalert.site/report?utm_source=google&utm_medium=cpc&utm_campaign=clean-up&evil=<script>&token=abc',
      'https://example.com/story?secret=1'
    );
    expect(first).toMatchObject({
      utm_source: 'google',
      utm_medium: 'cpc',
      utm_campaign: 'clean-up',
      landingPath: '/report',
      referrer: 'https://example.com/story',
    });
    expect(JSON.stringify(first)).not.toContain('secret');
    expect(JSON.stringify(first)).not.toContain('evil');
    const second = captureAttribution('https://civicalert.site/?utm_source=other');
    expect(second?.utm_source).toBe('google');
  });

  it('register payload carries attribution + turnstile token only when present', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => ({
      ok: true,
      json: async () => ({ message: 'ok' }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await api.register('a@example.com', 'password123', 'A');
    let body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.attribution).toBeUndefined();
    expect(body.turnstileToken).toBeUndefined();

    saveConsent(false, true);
    captureAttribution('https://civicalert.site/?utm_source=newsletter');
    setTurnstileToken('tok-123');
    await api.register('a@example.com', 'password123', 'A');
    body = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(body.attribution.utm_source).toBe('newsletter');
    expect(body.turnstileToken).toBe('tok-123');

    const form = new FormData();
    form.append('title', 'x');
    await api.createReport(form, 'idem-1');
    const sentForm = fetchMock.mock.calls[2][1]?.body as FormData;
    expect(sentForm.get('turnstileToken')).toBe('tok-123');
  });
});

describe('SEO seams', () => {
  it('private routes and VITE_NOINDEX are noindex; canonical strips query', () => {
    for (const route of ['/login', '/register', '/my-reports', '/moderation', '/agency', '/admin', '/notifications', '/track']) {
      expect(isPrivateRoute(route)).toBe(true);
      expect(shouldNoindex(route)).toBe(true);
    }
    expect(shouldNoindex('/')).toBe(false);
    expect(shouldNoindex('/reports')).toBe(false);
    expect(applyRobotsMeta('/admin')).toBe('noindex, nofollow');
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow'
    );
    expect(applyRobotsMeta('/about')).toBe('index, follow');
    expect(canonicalUrl('/about')).toBe('https://civicalert.site/about');

    vi.stubEnv('VITE_NOINDEX', 'true');
    expect(shouldNoindex('/')).toBe(true);
    expect(applyRobotsMeta('/')).toBe('noindex, nofollow');
    vi.stubEnv('VITE_SITE_URL', 'https://preview.example.test/');
    expect(canonicalUrl('/about')).toBe('https://preview.example.test/about');
  });

  it('robots.txt: AI search allowed public, training disallowed, private disallowed', () => {
    const robots = repoFile('public/robots.txt');
    for (const bot of ['OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot']) {
      expect(robots).toContain(`User-agent: ${bot}`);
    }
    for (const bot of ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Applebot-Extended']) {
      const section = robots.split(`User-agent: ${bot}`)[1] ?? '';
      expect(section).toContain('Disallow: /');
    }
    for (const route of ['/login', '/register', '/my-reports', '/moderation', '/agency', '/admin', '/notifications', '/track']) {
      expect(robots).toContain(`Disallow: ${route}`);
    }
    expect(robots).toContain('Sitemap: https://civicalert.site/sitemap.xml');
  });

  it('llms.txt is accurate and sitemap lists public routes with lastmod only', () => {
    const llms = repoFile('public/llms.txt');
    expect(llms).toMatch(/independent/i);
    expect(llms).toMatch(/NOT a government agency/i);
    expect(llms).toMatch(/no NIPOST partnership/i);
    expect(llms).toMatch(/preview\/pilot/i);
    expect(llms).not.toMatch(/official partner|government partner/i);

    const sitemap = repoFile('public/sitemap.xml');
    expect(sitemap).toContain('https://civicalert.site/report');
    expect(sitemap).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    for (const route of ['/track', '/login', '/admin', '/moderation']) {
      expect(sitemap).not.toContain(`civicalert.site${route}<`);
    }
  });

  it('headers: vercel.json + .htaccess carry CSP/HSTS/etc, SPA fallback preserved', () => {
    const vercel = JSON.parse(repoFile('vercel.json')) as {
      rewrites: unknown[];
      headers: { headers: { key: string; value: string }[] }[];
    };
    const map = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));
    expect(map['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(map['Content-Security-Policy']).toContain('https://*.tile.openstreetmap.org');
    expect(map['Content-Security-Policy']).toContain('https://challenges.cloudflare.com');
    expect(map['Content-Security-Policy']).toContain("connect-src 'self' https:");
    expect(map['Strict-Transport-Security']).toContain('max-age=31536000');
    expect(map['X-Content-Type-Options']).toBe('nosniff');
    expect(map['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(map['Permissions-Policy']).toContain('geolocation=(self)');
    expect(map['Permissions-Policy']).toContain('camera=(self)');

    const htaccess = repoFile('public/.htaccess');
    expect(htaccess).toContain('RewriteRule . /index.html [L]');
    expect(htaccess).toContain('Strict-Transport-Security');
    expect(htaccess).toContain("frame-ancestors 'none'");
    expect(htaccess).toContain('max-age=31536000, immutable');
  });

  it('index.html has Organization+WebSite schema and no invented FAQ schema', () => {
    const index = repoFile('index.html');
    expect(index).toContain('"@type": "Organization"');
    expect(index).toContain('"@type": "WebSite"');
    expect(index).not.toContain('FAQPage');
  });
});

describe('turnstile + client error beacon seams', () => {
  it('turnstile renders nothing and loads no script when unconfigured', () => {
    const { container } = render(<Turnstile action="register" />);
    expect(container.innerHTML).toBe('');
    expect(document.querySelector('script[data-civicalert-tag="turnstile"]')).toBeNull();
  });

  it('error beacon scrubs, caps, and stays off without an API base URL', () => {
    expect(scrubClientErrorText('boom https://x.test/p?token=abc Bearer abc.def')).not.toContain('token=abc');
    expect(scrubClientErrorText('boom https://x.test/p?token=abc')).toContain('https://x.test/p');
    expect(reportClientError('no api configured')).toBe(false);

    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => ({ ok: true, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetchMock);
    for (let i = 0; i < 8; i += 1) reportClientError(`error ${i} ?secret=${i}`);
    expect(fetchMock.mock.calls.length).toBeLessThanOrEqual(5);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/api/v1/client-errors/');
    expect(String(fetchMock.mock.calls[0][1]?.body)).not.toContain('secret=');
  });
});
