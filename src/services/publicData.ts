/**
 * Public-page data wiring (slice 10).
 *
 * Two honest modes, never blended silently:
 * - Live: VITE_API_BASE_URL is configured, so public pages read/write the
 *   CivicAlert API (approved public projection only for anonymous views).
 * - Demo: the API is unconfigured, so the existing device-only
 *   localStorage demonstration runs, clearly labelled. Nothing entered in
 *   demo mode is transmitted anywhere.
 *
 * When the API is configured but unreachable, read pages may fall back to
 * the labelled demo data with an explicit "unreachable" notice; writes
 * never fall back silently — the user is told nothing was sent and may
 * explicitly choose to save a device-only demo copy instead.
 */
import {
  PublicReportProjection,
  ReporterReportProjection,
  apiBaseUrl,
  isApiConfigured,
} from './apiClient';
import { Report, ReportCategorySlug, ReportStatus } from '../types';

export type PublicMode = 'live' | 'demo';

export function publicMode(): PublicMode {
  return isApiConfigured() ? 'live' : 'demo';
}

export const CONSENT_VERSION = 'web-v1';

const KNOWN_STATUSES: ReportStatus[] = [
  'submitted',
  'under_review',
  'in_progress',
  'resolved',
  'rejected',
  'duplicate',
  'reopened',
  'closed_unverified',
];

function asStatus(value: string | null | undefined, fallback: ReportStatus): ReportStatus {
  return KNOWN_STATUSES.includes(value as ReportStatus) ? (value as ReportStatus) : fallback;
}

/** Signed media URLs come back relative to the API origin. */
export function mediaUrl(downloadUrl: string | undefined): string {
  if (!downloadUrl) return '';
  return downloadUrl.startsWith('http') ? downloadUrl : `${apiBaseUrl()}${downloadUrl}`;
}

/**
 * Map an API projection onto the report shape the existing public UI
 * renders. Only fields the projection actually carries are populated:
 * no precise GPS, contact or postcode value is invented for public views.
 */
export function projectionToReport(
  projection: PublicReportProjection | ReporterReportProjection
): Report {
  const reporter = projection as ReporterReportProjection;
  const isReporterView = typeof reporter.visibility === 'string';
  const status = asStatus(projection.status, 'submitted');
  const visibility: Report['visibility'] = isReporterView
    ? reporter.visibility === 'approved'
      ? 'public'
      : reporter.visibility === 'rejected'
        ? 'rejected'
        : reporter.visibility === 'hidden'
          ? 'redacted'
          : 'pending_review'
    : 'public';
  return {
    id: projection.publicId,
    publicId: projection.publicId,
    categorySlug: projection.category.slug as ReportCategorySlug,
    categoryTitle: projection.category.label,
    title: projection.title || projection.category.label,
    description: projection.description,
    status,
    visibility,
    preciseLocation:
      isReporterView && reporter.preciseLocation
        ? {
            lat: reporter.preciseLocation.lat,
            lng: reporter.preciseLocation.lng,
            streetAddress: reporter.address || undefined,
          }
        : undefined,
    publicLocation: {
      // Null means a moderator hid the pin; keep it absent, never precise.
      lat: projection.publicLocation?.lat,
      lng: projection.publicLocation?.lng,
      generalArea: projection.lga || projection.state,
      state: projection.state,
      lga: projection.lga || undefined,
    },
    postcodeStatus:
      projection.postcodeStatus === 'verified'
        ? 'verified'
        : projection.postcodeStatus === 'not_found'
          ? 'not_found'
          : projection.postcodeStatus === 'unavailable'
            ? 'unavailable'
            : 'not_checked',
    hidePublicName: isReporterView ? reporter.hidePublicName : !projection.reporterName,
    reporterName: projection.reporterName ?? undefined,
    media: projection.media
      .filter((m) => m.downloadUrl)
      .map((m) => ({
        id: m.id,
        url: mediaUrl(m.downloadUrl),
        alt: projection.title || projection.category.label,
        isPublic: true,
        moderationStatus: 'approved' as const,
      })),
    followUpRequested: false,
    // The public projection carries no follow-up count; 0 here means
    // "not shown", and live UI must not present it as a real count.
    followUpCount: 0,
    isDemo: projection.isDemo,
    createdAt: projection.createdAt,
    updatedAt: projection.publishedAt ?? projection.createdAt,
    events: projection.events.map((event, index) => ({
      id: `${projection.publicId}-event-${index}`,
      reportId: projection.publicId,
      eventType: event.eventType,
      fromStatus: event.fromStatus ? asStatus(event.fromStatus, status) : undefined,
      toStatus: asStatus(event.toStatus, status),
      actorLabel: event.actorLabel,
      actorType:
        event.sourceType === 'verified_agency'
          ? ('pilot_agency' as const)
          : event.sourceType === 'civicalert_moderator'
            ? ('civicalert_moderator' as const)
            : event.sourceType === 'reporter'
              ? ('citizen' as const)
              : ('system' as const),
      publicNote: event.publicNote,
      createdAt: event.occurredAt,
    })),
  };
}

/** Convert the browser-stripped photo data URL back into an upload blob. */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',', 2);
  const contentType = /data:([^;]+)/.exec(header)?.[1] ?? 'image/jpeg';
  const binary = atob(base64 ?? '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: contentType });
}

export interface ReportSubmissionInput {
  categorySlug: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  state: string;
  lga?: string;
  /** General area/landmark + street detail; stored privately server-side. */
  address?: string;
  postcode?: string;
  hidePublicName: boolean;
  reporterName?: string;
  reporterContact?: string;
  /** Browser-stripped photo (EXIF already removed) as a data URL. */
  photoDataUrl?: string;
  /** Honeypot: real users never fill this; the API rejects it if set. */
  website?: string;
}

/** Multipart body for POST /reports/ (photo optional, honeypot included). */
export function buildReportFormData(input: ReportSubmissionInput): FormData {
  const form = new FormData();
  form.set('category', input.categorySlug);
  form.set('title', input.title);
  form.set('description', input.description);
  form.set('lat', String(input.lat));
  form.set('lng', String(input.lng));
  form.set('state', input.state);
  if (input.lga) form.set('lga', input.lga);
  if (input.address) form.set('address', input.address);
  if (input.postcode) form.set('postcode', input.postcode);
  form.set('hidePublicName', String(input.hidePublicName));
  if (!input.hidePublicName && input.reporterName) form.set('reporterName', input.reporterName);
  if (input.reporterContact) form.set('reporterContact', input.reporterContact);
  form.set('locationSource', 'manual_pin');
  form.set('consentVersion', CONSENT_VERSION);
  form.set('website', input.website ?? '');
  if (input.photoDataUrl) {
    const blob = dataUrlToBlob(input.photoDataUrl);
    const extension = blob.type === 'image/png' ? 'png' : 'jpg';
    form.append('photos', blob, `evidence.${extension}`);
  }
  return form;
}

/** Retry-safe key so a double submit cannot create two reports. */
export function newIdempotencyKey(): string {
  const webCrypto: Crypto | undefined =
    typeof crypto !== 'undefined' ? crypto : undefined;
  if (webCrypto && typeof webCrypto.randomUUID === 'function') return webCrypto.randomUUID();
  const bytes = new Uint8Array(16);
  webCrypto?.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
