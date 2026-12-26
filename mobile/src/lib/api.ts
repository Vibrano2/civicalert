/**
 * Typed CivicAlert API client. Base URL from EXPO_PUBLIC_API_BASE_URL
 * (e.g. https://api.civicalert.site); /api/v1 is appended here.
 * When unset, every call fails honestly with code "api_unconfigured" and
 * screens show the labelled unconfigured/demo state: nothing is
 * transmitted and no success is faked.
 */
import {
  Analytics,
  ApiError,
  ApiUser,
  AuditRow,
  CreateReportResult,
  FlagItem,
  FollowUpItem,
  InboxItem,
  NotificationItem,
  PublicReport,
  PublicStats,
  ReporterReport,
  RoleAssignment,
  StaffReport,
  apiUrl,
  errorFromResponse,
  normalizeBaseUrl,
} from './core';
import { getToken } from './storage';

export * from './core';

export const CONSENT_VERSION = 'mobile-v1';

export function apiBaseUrl(): string {
  return normalizeBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL);
}

export function isApiConfigured(): boolean {
  return apiBaseUrl().length > 0;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!isApiConfigured()) {
    throw new ApiError(
      0,
      'api_unconfigured',
      'The CivicAlert API is not configured in this build (EXPO_PUBLIC_API_BASE_URL is unset), so this cannot be sent to CivicAlert. Nothing was transmitted.',
    );
  }
  const headers = new Headers(options.headers);
  const token = await getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  let response: Response;
  try {
    response = await fetch(apiUrl(apiBaseUrl(), path), { ...options, headers });
  } catch {
    throw new ApiError(
      0,
      'network_error',
      'Could not reach the CivicAlert API. Nothing was sent. Check your connection and try again.',
    );
  }
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) throw errorFromResponse(response.status, data);
  return data as T;
}

const get = <T,>(path: string) => request<T>(path);
const post = <T,>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
const enc = encodeURIComponent;

export interface PhotoFile {
  uri: string;
  name: string;
  type: string;
}

/** Append an RN image-picker asset to FormData in the shape RN fetch expects. */
export function appendPhoto(form: FormData, key: string, photo: PhotoFile): void {
  form.append(key, { uri: photo.uri, name: photo.name, type: photo.type } as unknown as Blob);
}

export function newIdempotencyKey(): string {
  const c: Crypto | undefined = typeof crypto !== 'undefined' ? crypto : undefined;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `mob-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export const api = {
  health: () => get<{ status: string }>('/health/'),
  categories: () => get<{ results: { slug: string; label: string }[] }>('/categories/'),
  publicStats: () => get<PublicStats>('/public/stats/'),

  // Auth
  register: (email: string, password: string, displayName = '') =>
    post<{ message: string }>('/auth/register/', { email, password, displayName }),
  login: (email: string, password: string, totpCode?: string) =>
    post<{ token: string; user: ApiUser; totpEnrollmentRequired: boolean }>('/auth/login/', {
      email,
      password,
      ...(totpCode ? { totpCode } : {}),
    }),
  logout: () => post<{ message: string }>('/auth/logout/'),
  logoutAll: () => post<{ message: string }>('/auth/logout-all/'),
  me: () => get<ApiUser>('/auth/me/'),
  otpRequest: (email: string, purpose: 'verify' | 'login' = 'login') =>
    post<{ message: string }>('/auth/otp/request/', { email, purpose }),
  otpVerify: (email: string, code: string, purpose: 'verify' | 'login' = 'login') =>
    post<{ token: string; user: ApiUser }>('/auth/otp/verify/', { email, code, purpose }),
  totpEnroll: () => post<{ secret: string; otpauthUrl: string; message: string }>('/auth/totp/enroll/'),
  totpVerify: (code: string) => post<{ message: string }>('/auth/totp/verify/', { code }),
  totpDisable: (code: string) => post<{ message: string }>('/auth/totp/disable/', { code }),

  // Reports (public + reporter)
  createReport: (form: FormData, idempotencyKey: string) =>
    request<CreateReportResult>('/reports/', {
      method: 'POST',
      body: form,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  trackReport: (publicId: string, trackingSecret: string) =>
    post<ReporterReport>(`/reports/${enc(publicId)}/track/`, { trackingSecret }),
  publicReports: (params: { category?: string; state?: string; page?: number; pageSize?: number } = {}) => {
    const q = new URLSearchParams();
    if (params.category) q.set('category', params.category);
    if (params.state) q.set('state', params.state);
    q.set('page', String(params.page ?? 1));
    q.set('pageSize', String(params.pageSize ?? 50));
    // Demo rows are never requested: approved real reports only.
    return get<{ results: PublicReport[]; page: number; pageSize: number; total: number }>(
      `/public/reports/?${q.toString()}`,
    );
  },
  publicReport: (publicId: string) => get<PublicReport>(`/public/reports/${enc(publicId)}/`),
  myReports: () => get<{ results: ReporterReport[]; total: number }>('/me/reports/?pageSize=50'),
  followUp: (publicId: string, body: { reason?: string; trackingSecret?: string }) =>
    post<{ id: number; status: string; message: string }>(`/reports/${enc(publicId)}/follow-up/`, body),
  flagReport: (publicId: string, reason: string, details = '') =>
    post<{ id: number; status: string; message: string }>(`/public/reports/${enc(publicId)}/flag/`, {
      reason,
      details,
    }),
  postcodeLookup: (postcode: string) =>
    post<{
      input: string;
      normalizedCode?: string | null;
      verificationStatus: string;
      locationDescription?: string | null;
      provider: string;
      message?: string;
    }>('/postcodes/lookup/', { postcode }),

  // Intake
  pilotRequest: (body: Record<string, string>) =>
    post<{ id: number; status: string; message: string }>('/pilots/requests/', body),
  contact: (body: Record<string, string>) =>
    post<{ id: number; status: string; message: string }>('/contact/', body),

  // Notifications
  notifications: () =>
    get<{ results: NotificationItem[]; unread: number; total: number }>('/me/notifications/'),
  notificationRead: (id: number) => post(`/me/notifications/${id}/read/`, {}),
  notificationsReadAll: () => post<{ markedRead: number }>('/me/notifications/read-all/', {}),

  // Moderation (moderator/admin, scoped, TOTP-gated server-side)
  moderationQueue: (visibility = 'pending_review') =>
    get<{ results: StaffReport[]; total: number }>(
      `/staff/moderation/queue/${visibility ? `?visibility=${enc(visibility)}` : ''}`,
    ),
  moderationDetail: (publicId: string) => get<StaffReport>(`/staff/moderation/reports/${enc(publicId)}/`),
  moderationRedact: (publicId: string, body: Record<string, unknown>) =>
    post<StaffReport>(`/staff/moderation/reports/${enc(publicId)}/redact/`, body),
  moderationMedia: (publicId: string, mediaId: string, decision: string, reason: string) =>
    post(`/staff/moderation/reports/${enc(publicId)}/media/${enc(mediaId)}/`, { decision, reason }),
  moderationApprove: (publicId: string, reason: string) =>
    post<StaffReport>(`/staff/moderation/reports/${enc(publicId)}/approve/`, { reason }),
  moderationReject: (publicId: string, reason: string) =>
    post<StaffReport>(`/staff/moderation/reports/${enc(publicId)}/reject/`, { reason }),
  moderationMerge: (publicId: string, canonicalPublicId: string, reason: string) =>
    post<StaffReport>(`/staff/moderation/reports/${enc(publicId)}/merge/`, { canonicalPublicId, reason }),
  moderationAssign: (publicId: string, body: Record<string, unknown>) =>
    post(`/staff/moderation/reports/${enc(publicId)}/assign/`, body),
  duplicateHints: (publicId: string) =>
    get<{ results: StaffReport[]; method: string }>(`/staff/moderation/reports/${enc(publicId)}/duplicate-hints/`),
  moderationFlags: () => get<{ results: FlagItem[] }>('/staff/moderation/flags/?status=open'),
  flagReview: (flagId: number, outcome: string, reason: string, hideReport = false) =>
    post(`/staff/moderation/flags/${flagId}/review/`, { outcome, reason, hideReport }),
  organizations: () =>
    get<{ results: { id: number; name: string; partnershipStatus: string }[] }>('/staff/organizations/'),
  createOrganization: (body: Record<string, unknown>) => post('/staff/organizations/', body),
  staffFollowUps: () => get<{ results: FollowUpItem[] }>('/staff/follow-ups/?status=open'),
  followUpHandle: (id: number) => post(`/staff/follow-ups/${id}/handle/`, {}),

  // Agency (assigned only, in scope)
  agencyQueue: () => get<{ results: StaffReport[]; total: number }>('/agency/reports/'),
  agencyDetail: (publicId: string) => get<StaffReport>(`/agency/reports/${enc(publicId)}/`),
  agencyTransition: (publicId: string, form: FormData) =>
    request<StaffReport>(`/agency/reports/${enc(publicId)}/transition/`, { method: 'POST', body: form }),
  agencyFollowUps: () => get<{ results: FollowUpItem[] }>('/agency/follow-ups/'),

  // Admin
  adminInbox: () => get<{ results: InboxItem[]; total: number }>('/admin/inbox/'),
  adminInboxUpdate: (kind: string, id: number, status: string, responseNote: string) =>
    post<InboxItem>(`/admin/inbox/${enc(kind)}/${id}/`, { status, responseNote }),
  adminAnalytics: () => get<Analytics>('/admin/analytics/'),
  adminAudit: () => get<{ results: AuditRow[]; total: number }>('/admin/audit/'),
  roleAssignments: () => get<{ results: RoleAssignment[] }>('/admin/role-assignments/'),
  grantRole: (body: Record<string, unknown>) => post<RoleAssignment>('/admin/role-assignments/', body),
  revokeRole: (id: number) =>
    request<{ message: string }>(`/admin/role-assignments/${id}/`, { method: 'DELETE' }),
};
