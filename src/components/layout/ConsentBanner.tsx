import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ConsentChoice,
  OPEN_CONSENT_EVENT,
  getEffectiveConsent,
  getStoredConsent,
  hasGlobalPrivacyControl,
  saveConsent,
} from '../../services/consent';
import { captureAttribution, clearAttribution } from '../../services/attribution';

const btnCls =
  'inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-none';
const primaryCls = `${btnCls} bg-[#0B7A3E] text-white hover:bg-[#096b35]`;
const secondaryCls = `${btnCls} border border-slate-300 bg-white text-[#0F2747] hover:bg-slate-50`;

/**
 * Consent banner + manager. Shows until a choice is stored; reopened
 * from the footer "Privacy choices" button. Under Global Privacy
 * Control the choice is auto-rejected and the banner only explains
 * that (no accept path that would override the signal).
 */
export const ConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [gpcNoteDismissed, setGpcNoteDismissed] = useState(false);
  const gpc = hasGlobalPrivacyControl();

  useEffect(() => {
    if (gpc) {
      clearAttribution();
      try {
        setGpcNoteDismissed(window.sessionStorage.getItem('civicalert_gpc_note') === '1');
      } catch {
        setGpcNoteDismissed(false);
      }
      setVisible(true);
      return;
    }
    setVisible(getStoredConsent() === null);
  }, [gpc]);

  useEffect(() => {
    const open = () => {
      const current: ConsentChoice | null = getEffectiveConsent();
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setManaging(true);
      setGpcNoteDismissed(false);
      setVisible(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  const decide = useCallback((nextAnalytics: boolean, nextMarketing: boolean, source: 'banner' | 'manage') => {
    const choice = saveConsent(nextAnalytics, nextMarketing, source);
    if (!choice.analytics && !choice.marketing) clearAttribution();
    else captureAttribution();
    setManaging(false);
    setVisible(false);
  }, []);

  if (!visible || (gpc && gpcNoteDismissed && !managing)) return null;

  return (
    <div
      role="region"
      aria-label="Privacy choices"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white shadow-[0_-4px_24px_rgba(15,39,71,0.12)]"
    >
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        {gpc ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#0F2747]" role="status">
              <strong>Global Privacy Control honoured.</strong> Your browser asked us not to
              sell or share your data, so analytics and marketing cookies are off and no
              attribution is stored. See our{' '}
              <Link className="font-semibold text-[#0B7A3E] underline" to="/privacy">
                Privacy Policy
              </Link>
              .
            </p>
            <button
              type="button"
              aria-label="Dismiss Global Privacy Control notice"
              className={`${primaryCls} shrink-0`}
              onClick={() => {
                try {
                  window.sessionStorage.setItem('civicalert_gpc_note', '1');
                } catch {
                  /* ignore */
                }
                setGpcNoteDismissed(true);
                setManaging(false);
                setVisible(false);
              }}
            >
              Got it
            </button>
          </div>
        ) : managing ? (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#0F2747]">Manage privacy choices</h2>
              <p className="mt-1 text-sm text-[#475569]">
                Essential storage (sign-in, your reports on this device, this choice) is
                always on. Everything else stays off unless you turn it on.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  aria-label="Allow analytics cookies"
                  className="mt-1 h-5 w-5 shrink-0 accent-[#0B7A3E]"
                />
                <span className="text-sm">
                  <span className="block font-semibold text-[#0F2747]">Analytics</span>
                  <span className="text-[#475569]">
                    Helps us understand which pages are used. No advertising profiles.
                  </span>
                </span>
              </label>
              <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  aria-label="Allow marketing cookies"
                  className="mt-1 h-5 w-5 shrink-0 accent-[#0B7A3E]"
                />
                <span className="text-sm">
                  <span className="block font-semibold text-[#0F2747]">Marketing</span>
                  <span className="text-[#475569]">
                    Ad measurement (Google/Meta) and campaign attribution, only if configured.
                  </span>
                </span>
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-label="Save privacy choices"
                className={primaryCls}
                onClick={() => decide(analytics, marketing, 'manage')}
              >
                Save choices
              </button>
              <button
                type="button"
                aria-label="Reject all non-essential cookies"
                className={secondaryCls}
                onClick={() => decide(false, false, 'manage')}
              >
                Reject all
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <p className="max-w-3xl text-sm text-[#0F2747]">
              <strong>Your privacy choices.</strong> CivicAlert uses essential storage to run
              reporting and sign-in. Analytics and marketing cookies stay off unless you
              accept them. See our{' '}
              <Link className="font-semibold text-[#0B7A3E] underline" to="/privacy">
                Privacy Policy
              </Link>
              .
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-label="Accept analytics and marketing cookies"
                className={primaryCls}
                onClick={() => decide(true, true, 'banner')}
              >
                Accept all
              </button>
              <button
                type="button"
                aria-label="Reject analytics and marketing cookies"
                className={secondaryCls}
                onClick={() => decide(false, false, 'banner')}
              >
                Reject all
              </button>
              <button
                type="button"
                aria-label="Manage privacy choices"
                className={secondaryCls}
                onClick={() => setManaging(true)}
              >
                Manage choices
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
