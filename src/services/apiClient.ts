/**
 * CivicAlert API client (staff slices 3-9 + public wiring slice 10).
 *
 * Base URL comes from VITE_API_BASE_URL (e.g. https://api.civicalert.site).
 * When it is unset the client fails honestly with code "api_unconfigured"
 * and public pages run the clearly labelled device-only demo instead of
 * pretending a backend exists. The bearer token is stored in
 * localStorage; the server stores only its SHA-256 hash and can revoke it.
 */
import { getAttribution } from './attribution';

export interface ApiRole {
  role: 'reporter' | 'moderator' | 'agency_officer' | 'admin';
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
  events: {
    eventType: string;
    toStatus: string | null;
    actorLabel: string;
    publicNote: string;
    reason?: string;
    occurredAt: string;
  }[];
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

/** Approved public projection: the only shape anonymous callers receive. */
export interface PublicReportProjection {
  publicId: string;
  category: { slug: string; label: string };
  title: string;
  description: string;
  status: string;
  state: string;
  lga: string;
  /** Grid-snapped (~1.1 km) pin, coarsened further or null when hidden. */
  publicLocation: { lat: number; lng: number } | null;
  locationPrecision: string;
  postcodeStatus: string;
  reporterName: string | null;
  isDemo: boolean;
  media: { id: string; contentType: string; downloadUrl?: string; moderationStatus?: string }[];
  events: {
    eventType: string;
    fromStatus: string | null;
    toStatus: string | null;
    actorLabel: string;
    sourceType: string;
    publicNote: string;
    occurredAt: string;
  }[];
  createdAt: string;
  publishedAt: string | null;
}

/** Owner / tracking-secret view of one's own report. */
export interface ReporterReportProjection extends PublicReportProjection {
  visibility: string;
  preciseLocation: { lat: number; lng: number };
  address: string;
  hidePublicName: boolean;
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

export interface PublicStats {
  totalApproved: number;
  byCategory: Record<string, number>;
  byState: Record<string, number>;
  byStatus: Record<string, number>;
  method: string;
  generatedAt: string;
}

export class ApiError extends Error {
  code: string;
  status: number;
  data: Record<string, unknown>;
  constructor(status: number, code: string, message: string, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

/** Honest user-facing text for an API failure; never invents success. */
export function apiErrorText(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return 'Something went wrong. Please try again.';
}

/** True when the API could not be reached at all (vs. it answered). */
export function isNetworkError(err: unknown): boolean {
  return err instanceof ApiError && err.code === 'network_error';
}

const TOKEN_KEY = 'civicalert_api_token';

/**
 * Turnstile token seam: set by the Turnstile widget when
 * VITE_TURNSTILE_SITE_KEY is configured; null (and omitted from every
 * payload) when unconfigured, so forms never break without it.
 */
let turnstileToken: string | null = null;

export function setTurnstileToken(token: string | null): void {
  turnstileToken = token && token.trim() ? token.trim() : null;
}

export function getTurnstileToken(): string | null {
  return turnstileToken;
}

function withTurnstile<T extends Record<string, unknown>>(body: T): T {
  return turnstileToken ? { ...body, turnstileToken } : body;
}

export function apiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
  return raw.replace(/\/$/, '');
}

export function isApiConfigured(): boolean {
  return apiBaseUrl().length > 0;
}

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable: session simply will not persist */
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiError(
      0,
      'api_unconfigured',
      'The CivicAlert API is not configured for this site yet (VITE_API_BASE_URL is unset), so this cannot be sent to CivicAlert.'
    );
  }
  const headers = new Headers(options.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}/api/v1${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the CivicAlert API. Nothing was sent. Check your connection and try again.');
  }
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      String(data.code ?? 'request_failed'),
      String(data.message ?? `Request failed (${response.status}).`),
      data
    );
  }
  return data as T;
}

const get = <T,>(path: string) => request<T>(path);
const post = <T,>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  login: (email: string, password: string, totpCode?: string) =>
    post<{ token: string; user: ApiUser; totpEnrollmentRequired: boolean }>(
      '/auth/login/',
      withTurnstile({
        email,
        password,
        ...(totpCode ? { totpCode } : {}),
      })
    ),
  logout: () => post<{ message: string }>('/auth/logout/'),
  me: () => get<ApiUser>('/auth/me/'),
  totpEnroll: () => post<{ secret: string; otpauthUrl: string; message: string }>('/auth/totp/enroll/'),
  totpVerify: (code: string) => post<{ message: string }>('/auth/totp/verify/', { code }),

  moderationQueue: (visibility = 'pending_review') =>
    get<{ results: StaffReport[]; total: number }>(
      `/staff/moderation/queue/${visibility ? `?visibility=${encodeURIComponent(visibility)}` : ''}`
    ),
  moderationDetail: (publicId: string) => get<StaffReport>(`/staff/moderation/reports/${publicId}/`),
  moderationRedact: (publicId: string, body: Record<string, unknown>) =>
    post<StaffReport>(`/staff/moderation/reports/${publicId}/redact/`, body),
  moderationMedia: (publicId: string, mediaId: string, decision: string, reason: string) =>
    post(`/staff/moderation/reports/${publicId}/media/${mediaId}/`, { decision, reason }),
  moderationApprove: (publicId: string, reason: string) =>
    post<StaffReport>(`/staff/moderation/reports/${publicId}/approve/`, { reason }),
  moderationReject: (publicId: string, reason: string) =>
    post<StaffReport>(`/staff/moderation/reports/${publicId}/reject/`, { reason }),
  moderationMerge: (publicId: string, canonicalPublicId: string, reason: string) =>
    post<StaffReport>(`/staff/moderation/reports/${publicId}/merge/`, { canonicalPublicId, reason }),
  moderationAssign: (publicId: string, body: Record<string, unknown>) =>
    post(`/staff/moderation/reports/${publicId}/assign/`, body),
  duplicateHints: (publicId: string) =>
    get<{ results: StaffReport[]; method: string }>(
      `/staff/moderation/reports/${publicId}/duplicate-hints/`
    ),
  moderationFlags: () => get<{ results: FlagItem[] }>('/staff/moderation/flags/?status=open'),
  flagReview: (flagId: number, outcome: string, reason: string, hideReport = false) =>
    post(`/staff/moderation/flags/${flagId}/review/`, { outcome, reason, hideReport }),
  organizations: () =>
    get<{ results: { id: number; name: string; partnershipStatus: string }[] }>('/staff/organizations/'),
  staffFollowUps: () => get<{ results: FollowUpItem[] }>('/staff/follow-ups/?status=open'),
  followUpHandle: (id: number) => post(`/staff/follow-ups/${id}/handle/`, {}),

  agencyQueue: () => get<{ results: StaffReport[]; total: number }>('/agency/reports/'),
  agencyDetail: (publicId: string) => get<StaffReport>(`/agency/reports/${publicId}/`),
  agencyTransition: (publicId: string, form: FormData) =>
    request<StaffReport>(`/agency/reports/${publicId}/transition/`, { method: 'POST', body: form }),
  agencyFollowUps: () => get<{ results: FollowUpItem[] }>('/agency/follow-ups/'),

  notifications: () =>
    get<{ results: NotificationItem[]; unread: number; total: number }>('/me/notifications/'),
  notificationRead: (id: number) => post(`/me/notifications/${id}/read/`, {}),
  notificationsReadAll: () => post<{ markedRead: number }>('/me/notifications/read-all/', {}),

  // --- Public wiring (slice 10) -------------------------------------------
  register: (email: string, password: string, displayName = '') => {
    // First-touch UTM attribution rides along only when the visitor
    // consented to analytics/marketing (see services/attribution.ts);
    // otherwise the field is omitted entirely.
    const attribution = getAttribution();
    return post<{ message: string }>(
      '/auth/register/',
      withTurnstile({
        email,
        password,
        displayName,
        ...(attribution ? { attribution } : {}),
      })
    );
  },
  otpRequest: (email: string, purpose: 'verify' | 'login' = 'login') =>
    post<{ message: string }>('/auth/otp/request/', withTurnstile({ email, purpose })),
  otpVerify: (email: string, code: string, purpose: 'verify' | 'login' = 'login') =>
    post<{ token: string; user: ApiUser }>(
      '/auth/otp/verify/',
      withTurnstile({ email, code, purpose })
    ),

  createReport: (form: FormData, idempotencyKey: string) => {
    if (turnstileToken && !form.has('turnstileToken')) {
      form.append('turnstileToken', turnstileToken);
    }
    return request<CreateReportResult>('/reports/', {
      method: 'POST',
      body: form,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  },
  trackReport: (publicId: string, trackingSecret: string) =>
    post<ReporterReportProjection>(`/reports/${encodeURIComponent(publicId)}/track/`, {
      trackingSecret,
    }),
  publicReports: (params: { category?: string; state?: string; page?: number; pageSize?: number } = {}) => {
    const query = new URLSearchParams();
    if (params.category) query.set('category', params.category);
    if (params.state) query.set('state', params.state);
    query.set('page', String(params.page ?? 1));
    query.set('pageSize', String(params.pageSize ?? 50));
    // Demo rows are never requested: the live board is approved real
    // reports only, segregated from demonstration data.
    return get<{ results: PublicReportProjection[]; page: number; pageSize: number; total: number }>(
      `/public/reports/?${query.toString()}`
    );
  },
  publicReport: (publicId: string) =>
    get<PublicReportProjection>(`/public/reports/${encodeURIComponent(publicId)}/`),
  myReports: () =>
    get<{ results: ReporterReportProjection[]; total: number }>('/me/reports/?pageSize=50'),
  followUp: (publicId: string, body: { reason?: string; trackingSecret?: string }) =>
    post<{ id: number; status: string; message: string }>(
      `/reports/${encodeURIComponent(publicId)}/follow-up/`,
      body
    ),
  flagReport: (publicId: string, reason: string, details = '') =>
    post<{ id: number; status: string; message: string }>(
      `/public/reports/${encodeURIComponent(publicId)}/flag/`,
      { reason, details }
    ),
  postcodeLookup: (postcode: string) =>
    post<{
      input: string;
      normalizedCode?: string | null;
      verificationStatus: string;
      locationDescription?: string | null;
      provider: string;
      message?: string;
    }>('/postcodes/lookup/', { postcode }),
  pilotRequest: (body: Record<string, string>) =>
    post<{ id: number; status: string; message: string }>('/pilots/requests/', withTurnstile(body)),
  contact: (body: Record<string, string>) =>
    post<{ id: number; status: string; message: string }>('/contact/', withTurnstile(body)),
  publicStats: () => get<PublicStats>('/public/stats/'),

  adminInbox: () => get<{ results: InboxItem[]; total: number }>('/admin/inbox/'),
  adminInboxUpdate: (kind: string, id: number, status: string, responseNote: string) =>
    post<InboxItem>(`/admin/inbox/${kind}/${id}/`, { status, responseNote }),
  adminAnalytics: () => get<Analytics>('/admin/analytics/'),
  adminAudit: () => get<{ results: AuditRow[]; total: number }>('/admin/audit/'),
};

export function hasRole(user: ApiUser | null, ...roles: ApiRole['role'][]): boolean {
  return !!user && user.roles.some((r) => roles.includes(r.role));
}
