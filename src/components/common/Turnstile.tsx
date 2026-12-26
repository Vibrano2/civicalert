import React, { useEffect, useRef } from 'react';
import { setTurnstileToken } from '../../services/apiClient';

/**
 * Cloudflare Turnstile seam. Renders nothing and loads no script unless
 * VITE_TURNSTILE_SITE_KEY is set at build time, so unconfigured forms
 * behave exactly as before (token optional). When configured, the
 * widget token is handed to the caller and stored on the API client,
 * which attaches it to register/login/OTP/pilot/contact/report calls.
 */

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export function turnstileSiteKey(): string {
  return ((import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '').trim();
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-civicalert-tag="turnstile"]'
      );
      const script = existing ?? document.createElement('script');
      script.addEventListener('load', () => resolve(), { once: true });
      script.addEventListener('error', () => reject(new Error('turnstile_load_failed')), {
        once: true,
      });
      if (!existing) {
        script.async = true;
        script.defer = true;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.dataset.civicalertTag = 'turnstile';
        document.head.appendChild(script);
      }
    });
  }
  return scriptPromise;
}

export const Turnstile: React.FC<{
  onToken?: (token: string | null) => void;
  action?: string;
}> = ({ onToken, action }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const siteKey = turnstileSiteKey();

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let widgetId: string | null = null;
    let cancelled = false;
    const emit = (token: string | null) => {
      setTurnstileToken(token);
      onTokenRef.current?.(token);
    };
    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          ...(action ? { action } : {}),
          callback: (token) => emit(token),
          'expired-callback': () => emit(null),
          'error-callback': () => emit(null),
        });
      })
      .catch(() => emit(null));
    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          /* widget already gone */
        }
      }
      emit(null);
    };
  }, [siteKey, action]);

  if (!siteKey) return null;
  return (
    <div
      ref={containerRef}
      role="group"
      aria-label="Bot protection check"
      className="min-h-[65px]"
    />
  );
};
