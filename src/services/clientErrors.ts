/**
 * Client error beacon: window errors -> POST /api/v1/client-errors/.
 * Only when VITE_API_BASE_URL is configured. Payloads are scrubbed
 * (query strings, bearer tokens and long secrets removed, message
 * truncated, path only) and capped per page session so a render loop
 * cannot flood the API. No auth token is attached.
 */
import { apiBaseUrl, isApiConfigured } from './apiClient';

export const MAX_CLIENT_ERRORS_PER_SESSION = 5;

let sentCount = 0;
let installed = false;
const seen = new Set<string>();

export function scrubClientErrorText(text: string): string {
  return text
    .replace(/https?:\/\/[^\s'")]+/g, (match) => {
      try {
        const url = new URL(match);
        return `${url.origin}${url.pathname}`;
      } catch {
        return '[url]';
      }
    })
    .replace(/Bearer\s+[A-Za-z0-9._\-+/=]+/gi, 'Bearer [redacted]')
    .replace(/\b(token|secret|password|code|otp|authorization)=[^\s&]+/gi, '[redacted]')
    .replace(/\b[0-9a-f]{32,}\b/gi, '[redacted]')
    .slice(0, 300);
}

export function reportClientError(message: string, source = 'window.onerror'): boolean {
  if (!isApiConfigured() || sentCount >= MAX_CLIENT_ERRORS_PER_SESSION) return false;
  const cleanMessage = scrubClientErrorText(String(message || 'Unknown client error'));
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const dedupeKey = `${source}:${cleanMessage}:${path}`;
  if (seen.has(dedupeKey)) return false;
  seen.add(dedupeKey);
  sentCount += 1;
  try {
    void fetch(`${apiBaseUrl()}/api/v1/client-errors/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: cleanMessage, source, path }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    return false;
  }
  return true;
}

export function installClientErrorBeacon(): void {
  if (installed || typeof window === 'undefined' || !isApiConfigured()) return;
  installed = true;
  window.addEventListener('error', (event) => {
    reportClientError(event.message || 'Unknown client error', 'window.onerror');
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason instanceof Error ? event.reason.message : String(event.reason);
    reportClientError(reason, 'unhandledrejection');
  });
}

/** Test seam: reset cap/dedupe between cases. */
export function resetClientErrorBeaconForTests(): void {
  sentCount = 0;
  seen.clear();
}
