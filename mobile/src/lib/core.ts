/**
 * Pure, platform-free core: shared API shapes, validation and error mapping.
 * Kept free of React Native / Expo imports so it is unit-testable in Node
 * (src/__tests__) and reusable by every screen through src/lib/api.ts.
 * Shapes mirror backend/README.md and the web client (src/services/apiClient.ts).
 */

export type Role = 'reporter' | 'moderator' | 'agency_officer' | 'admin';

export interface ApiRole {
  role: Role;
  scopeState: string;
  scopeLga: string;
  categories: string[];
}

export interface ApiUser {
  id: number;
  email: string;
  displayName: string;
  emailVerified: boolean;
  roles: ApiRole[];
  totpEnrolled: boolean;
}

export interface ReportEvent {
  eventType: string;
  fromStatus?: string | null;
  toStatus: string | null;
  actorLabel: string;
  sourceType?: string;
  publicNote: string;
  reason?: string;
  occurredAt: string;
}

export interface PublicReport {
  publicId: string;
  category: { slug: string; label: string };
  title: string;
  description: string;
  status: string;
  state: string;
  lga: string;
  publicLocation: { lat: number; lng: number } | null;
  locationPrecision: string;
  postcodeStatus: string;
  reporterName: string | null;
  isDemo: boolean;
  media: { id: string; contentType: string; downloadUrl?: string; moderationStatus?: string }[];
  events: ReportEvent[];
  createdAt: string;
  publishedAt: string | null;
}

export interface ReporterReport extends PublicReport {
  visibility: string;
  preciseLocation: { lat: number; lng: number };
  address: string;
  hidePublicName: boolean;
}

export interface StaffReport {
  publicId: string;
  category: { slug: string; label: string };
  title: string;
  description: string;
  originalTitle?: string;
  originalDescription?: string;
  status: string;
  visibility: string;
  state: string;
  lga: string;
  isDemo: boolean;
  reporterContact?: string;
  reporterNamePrivate?: string;
  postcodeRaw?: string;
  postcodeStatus: string;
  locationPrecision?: string;
  canonicalPublicId?: string | null;
  assignedOrganization?: { id: number; name: string } | null;
  openFlags?: number;
  openFollowUps?: number;
  media: { id: string; contentType: string; moderationStatus: string }[];
  events: ReportEvent[];
  createdAt: string;
  flags?: FlagItem[];
  followUps?: FollowUpItem[];
}

export interface FlagItem {
  id: number;
  reportPublicId: string;
  reason: string;
  details: string;
  status: string;
  createdAt: string;
}

export interface FollowUpItem {
  id: number;
  reportPublicId: string;
  reason: string;
  status: string;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  kind: string;
  title: string;
  body: string;
  deliveryState: string;
  reportPublicId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface InboxItem {
  id: number;
  kind: 'pilot' | 'contact';
  status: string;
  message: string;
  responseNote: string;
  createdAt: string;
  organizationName?: string;
  contactName?: string;
  contactEmail?: string;
  state?: string;
  name?: string;
  email?: string;
  subject?: string;
}

export interface Analytics {
  totalReports: number;
  byCategory: Record<string, number>;
  byState: Record<string, number>;
  byStatus: Record<string, number>;
  byVisibility: Record<string, number>;
  medianModerationHours: number | null;
  moderatedCount: number;
  followUps: { total: number; open: number };
  openFlags: number;
  assignedReports: number;
  demoExcluded: boolean;
  method: string;
}

export interface AuditRow {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  actorEmail: string | null;
  createdAt: string;
}

export interface PublicStats {
  totalApproved: number;
  byCategory: Record<string, number>;
  byState: Record<string, number>;
  byStatus: Record<string, number>;
  method: string;
  generatedAt: string;
}

export interface CreateReportResult {
  publicId: string;
  /** Present only on first creation; shown once, never stored server-side. */
  trackingSecret?: string;
  status: string;
  visibility: string;
  isDemo: boolean;
  duplicate?: boolean;
  mediaErrors?: string[];
  message?: string;
}

export interface RoleAssignment {
  id: number;
  userEmail: string;
  role: Role;
  scopeState: string;
  scopeLga: string;
  categories: string[];
  isActive: boolean;
}

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Honest user-facing text for a failure; never invents success. */
export function apiErrorText(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong. Please try again.';
}

export function isUnconfigured(err: unknown): boolean {
  return err instanceof ApiError && err.code === 'api_unconfigured';
}

export function normalizeBaseUrl(raw: string | undefined | null): string {
  return (raw ?? '').trim().replace(/\/+$/, '');
}

export function apiUrl(base: string, path: string): string {
  return `${normalizeBaseUrl(base)}/api/v1${path.startsWith('/') ? path : `/${path}`}`;
}

/** Map a backend `{code, message, requestId}` error body to ApiError. */
export function errorFromResponse(status: number, data: unknown): ApiError {
  const body = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  return new ApiError(
    status,
    String(body.code ?? 'request_failed'),
    String(body.message ?? `Request failed (${status}).`),
  );
}

export function hasRole(user: ApiUser | null, ...roles: Role[]): boolean {
  return !!user && user.roles.some((r) => roles.includes(r.role));
}

export function isStaff(user: ApiUser | null): boolean {
  return hasRole(user, 'moderator', 'agency_officer', 'admin');
}

export const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  in_progress: 'In progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
  duplicate: 'Duplicate',
  reopened: 'Reopened',
  closed_unverified: 'Closed (unverified)',
  pending_review: 'Pending review',
  public: 'Public',
  redacted: 'Redacted',
  hidden: 'Hidden',
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}

// --- Report wizard validation ---------------------------------------------

export interface ReportDraft {
  category: string;
  title: string;
  description: string;
  lat: string;
  lng: string;
  state: string;
  lga: string;
  address: string;
  postcode: string;
  hidePublicName: boolean;
  reporterName: string;
  reporterContact: string;
  consent: boolean;
  photoCount: number;
}

export const EMPTY_DRAFT: ReportDraft = {
  category: '',
  title: '',
  description: '',
  lat: '',
  lng: '',
  state: '',
  lga: '',
  address: '',
  postcode: '',
  hidePublicName: true,
  reporterName: '',
  reporterContact: '',
  consent: false,
  photoCount: 0,
};

export function parseCoordinate(value: string, min: number, max: number): number | null {
  const n = Number(value.trim());
  if (!value.trim() || !Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

/** Nigeria bounding box check is a warning only; hard limits are lat/lng ranges. */
export function outsideNigeria(lat: number, lng: number): boolean {
  return lat < 4.2 || lat > 13.9 || lng < 2.6 || lng > 14.7;
}

export function validateReportStep(step: number, d: ReportDraft): string[] {
  const errors: string[] = [];
  if (step === 0 && !d.category) errors.push('Choose a category.');
  if (step === 1) {
    if (parseCoordinate(d.lat, -90, 90) === null) errors.push('Latitude must be a number between -90 and 90.');
    if (parseCoordinate(d.lng, -180, 180) === null) errors.push('Longitude must be a number between -180 and 180.');
    if (!d.state.trim()) errors.push('Choose the state where this happened.');
  }
  if (step === 2) {
    if (d.title.trim().length < 8) errors.push('Give the report a short title (at least 8 characters).');
    if (d.description.trim().length < 20) errors.push('Describe what you saw (at least 20 characters).');
    if (d.description.length > 4000) errors.push('Description is too long (4000 characters maximum).');
    const links = (d.description.match(/https?:\/\//gi) ?? []).length;
    if (links > 3) errors.push('Please remove links: at most 3 are allowed.');
    if (d.photoCount > 5) errors.push('At most 5 photos can be attached.');
  }
  if (step === 3) {
    if (!d.hidePublicName && !d.reporterName.trim())
      errors.push('Enter the name to show publicly, or hide your name.');
    if (d.postcode.trim() && !/^\d{6}$/.test(d.postcode.trim()))
      errors.push('Nigerian postcodes are 6 digits, or leave the field empty.');
  }
  if (step === 4 && !d.consent) errors.push('Please confirm the consent statement to submit.');
  return errors;
}

export function validateReport(d: ReportDraft): string[] {
  return [0, 1, 2, 3, 4].flatMap((s) => validateReportStep(s, d));
}

/**
 * Multipart fields for POST /reports/, matching the web client's
 * buildReportFormData contract. Photos are appended by the caller as
 * RN file objects under the `photos` key.
 */
export function reportFormFields(d: ReportDraft, consentVersion: string): [string, string][] {
  const fields: [string, string][] = [
    ['category', d.category],
    ['title', d.title.trim()],
    ['description', d.description.trim()],
    ['lat', String(parseCoordinate(d.lat, -90, 90))],
    ['lng', String(parseCoordinate(d.lng, -180, 180))],
    ['state', d.state.trim()],
    ['hidePublicName', String(d.hidePublicName)],
    ['locationSource', 'mobile_gps_or_manual'],
    ['consentVersion', consentVersion],
    ['website', ''], // honeypot, always empty for real users
  ];
  if (d.lga.trim()) fields.push(['lga', d.lga.trim()]);
  if (d.address.trim()) fields.push(['address', d.address.trim()]);
  if (d.postcode.trim()) fields.push(['postcode', d.postcode.trim()]);
  if (!d.hidePublicName && d.reporterName.trim()) fields.push(['reporterName', d.reporterName.trim()]);
  if (d.reporterContact.trim()) fields.push(['reporterContact', d.reporterContact.trim()]);
  return fields;
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password: string): string | null {
  if (password.length < 10) return 'Password must be at least 10 characters.';
  return null;
}

export function validateTracking(publicId: string, secret: string): string[] {
  const errors: string[] = [];
  if (!/^CA-\d{4}-[A-Z0-9-]+$/i.test(publicId.trim()))
    errors.push('Report ID looks like CA-2026-XXXXXXXX.');
  if (secret.trim().length < 8) errors.push('Enter the tracking secret you were shown once.');
  return errors;
}

/** External maps link for a (public, grid-snapped) pin. */
export function externalMapsUrl(lat: number, lng: number, label?: string): string {
  const q = label ? `${lat},${lng}(${encodeURIComponent(label)})` : `${lat},${lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}
