import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { ConsentBanner } from './ConsentBanner';
import { applyRobotsMeta, canonicalUrl } from '../../services/seo';
import { applyConsentTags, getEffectiveConsent, CONSENT_EVENT } from '../../services/consent';
import { captureAttribution } from '../../services/attribution';
import { installClientErrorBeacon } from '../../services/clientErrors';

interface LayoutProps {
  children: React.ReactNode;
}

const DEFAULT_DESCRIPTION =
  'CivicAlert helps citizens in Nigeria report environmental hazards — illegal dumping, blocked drainage, flooding, sewage and water pollution — and track follow-up. See it. Report it. Track the action.';

const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/': { title: 'CivicAlert | Cleaner Communities. Safer Nigeria.', description: DEFAULT_DESCRIPTION },
  '/report': {
    title: 'Report an Issue | CivicAlert',
    description:
      'Report an environmental hazard in Nigeria: category, map pin, photo evidence and a private tracking reference.',
  },
  '/track': {
    title: 'Track Your Report | CivicAlert',
    description: 'Track a CivicAlert report by its reference ID and private tracking secret.',
  },
  '/reports': {
    title: 'Public Reports | CivicAlert',
    description:
      'Public environmental incident reports across Nigeria, with approximate locations and status timelines.',
  },
  '/for-authorities': {
    title: 'For Authorities | CivicAlert',
    description:
      'How local authorities and agencies can pilot CivicAlert for environmental incident triage and accountable follow-up.',
  },
  '/pilot-request': {
    title: 'Request a Pilot | CivicAlert',
    description: 'Request a CivicAlert pilot for your authority, agency or community organisation.',
  },
  '/know-the-law': {
    title: 'Know the Law | CivicAlert',
    description:
      'Plain-language summaries of Nigerian environmental laws with sources, for public education. Not legal advice.',
  },
  '/about': {
    title: 'About | CivicAlert',
    description: 'What CivicAlert is, who it serves, and what it does not claim to be.',
  },
  '/contact': { title: 'Contact | CivicAlert', description: 'Contact the CivicAlert team.' },
  '/privacy': {
    title: 'Privacy Policy | CivicAlert',
    description: 'How CivicAlert handles reporter identity, location and photo data.',
  },
  '/terms': { title: 'Terms of Service | CivicAlert', description: 'Terms for using CivicAlert.' },
  '/login': { title: 'Sign in | CivicAlert', description: 'Sign in to CivicAlert staff and reporter tools.' },
  '/register': { title: 'Create account | CivicAlert', description: 'Create a CivicAlert reporter account or sign in with an email one-time code.' },
  '/my-reports': { title: 'My reports | CivicAlert', description: 'Your CivicAlert reports and their moderation status.' },
  '/moderation': { title: 'Moderation queue | CivicAlert', description: 'Scoped CivicAlert moderation queue.' },
  '/agency': { title: 'Agency dashboard | CivicAlert', description: 'Assigned reports for agency officers.' },
  '/admin': { title: 'Admin | CivicAlert', description: 'CivicAlert admin inbox, analytics and audit log.' },
  '/notifications': { title: 'Notifications | CivicAlert', description: 'Your CivicAlert notifications.' },
};

function setMeta(selector: string, attr: string, value: string) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { pathname, hash } = useLocation();

  // Per-route title/description/OG/canonical (SPA: updated client-side).
  useEffect(() => {
    const meta = pathname.startsWith('/reports/')
      ? {
          title: 'Report Details | CivicAlert',
          description:
            'Public environmental incident report with approximate location, evidence and status timeline.',
        }
      : ROUTE_META[pathname] ?? {
          title: 'Page Not Found | CivicAlert',
          description: DEFAULT_DESCRIPTION,
        };
    document.title = meta.title;
    setMeta('meta[name="description"]', 'content', meta.description);
    setMeta('meta[property="og:title"]', 'content', meta.title);
    setMeta('meta[property="og:description"]', 'content', meta.description);
    setMeta('meta[property="og:url"]', 'content', canonicalUrl(pathname));
    setMeta('meta[name="twitter:title"]', 'content', meta.title);
    setMeta('meta[name="twitter:description"]', 'content', meta.description);
    setMeta('link[rel="canonical"]', 'href', canonicalUrl(pathname));
    // Private routes and preview builds (VITE_NOINDEX=true) are noindex;
    // canonical/OG use pathname only, so query strings are stripped.
    applyRobotsMeta(pathname);
  }, [pathname]);

  // Consent-gated side effects: env-gated tags only after a stored
  // choice, first-touch UTM only with consent, error beacon only when
  // the API is configured. Nothing non-essential runs pre-consent.
  useEffect(() => {
    installClientErrorBeacon();
    applyConsentTags(getEffectiveConsent());
    captureAttribution();
    const onConsent = () => captureAttribution();
    window.addEventListener(CONSENT_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_EVENT, onConsent);
  }, []);

  // Scroll to top on route change, or to the hash target when present.
  useEffect(() => {
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:text-[#0F2747] focus:px-4 focus:py-2 focus:font-semibold"
      >
        Skip to main content
      </a>
      <Header />
      <main id="main-content" className="flex-grow">
        {children}
      </main>
      <Footer />
      <ConsentBanner />
    </div>
  );
};
