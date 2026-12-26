import { Report, ReportEvent, ReportCategorySlug } from '../types';
import { INITIAL_DEMO_REPORTS } from '../data/demoReports';
import { REPORT_CATEGORIES } from '../data/categories';

const STORAGE_KEY = 'civicalert_reports_store_v1';
const FOLLOW_UP_KEY = 'civicalert_followup_flags_v1';
/** One follow-up flag per report per device per 24 hours (demo abuse control). */
export const FOLLOW_UP_COOLDOWN_MS = 24 * 60 * 60 * 1000;

// Unambiguous alphabet (no 0/O/1/I/L) for human-readable references and secrets.
const TOKEN_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * DEMO-ONLY storage layer (used when VITE_API_BASE_URL is unset, or as an
 * explicitly labelled fallback when the API is unreachable).
 *
 * Reports here are stored only in this browser's
 * localStorage and are never transmitted to CivicAlert or any agency.
 * User-submitted reports therefore start (and stay) `pending_review`:
 * they are excluded from the public board and from public URLs, and can
 * only be viewed on this device by whoever holds the tracking secret.
 * Only the seeded demonstration reports are public.
 */

// Helper to snap public coordinates to a ~200-metre grid.
export function snapToPublicGrid(lat: number, lng: number): { lat: number; lng: number } {
  const GRID_SIZE = 0.002;
  const snappedLat = Math.round(lat / GRID_SIZE) * GRID_SIZE;
  const snappedLng = Math.round(lng / GRID_SIZE) * GRID_SIZE;
  return {
    lat: Number(snappedLat.toFixed(4)),
    lng: Number(snappedLng.toFixed(4)),
  };
}

function randomToken(length: number): string {
  // Rejection sampling over crypto.getRandomValues to avoid modulo bias.
  const max = Math.floor(256 / TOKEN_ALPHABET.length) * TOKEN_ALPHABET.length;
  let out = '';
  while (out.length < length) {
    const bytes = new Uint8Array(length - out.length);
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < max && out.length < length) {
        out += TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length];
      }
    }
  }
  return out;
}

/**
 * Public report reference, e.g. "CA-2026-K7QX4M9P".
 * 8 characters from a 31-symbol alphabet (~39.6 bits) instead of the old
 * 4-digit suffix (9,000 values), so references neither collide in
 * practice nor can be enumerated. Seeded demo IDs keep the old
 * CA-2026-NNNN format and remain valid lookups.
 */
export function generatePublicId(): string {
  return `CA-${new Date().getFullYear()}-${randomToken(8)}`;
}

/**
 * Tracking secret: 32 characters from a 31-symbol alphabet (~158 bits)
 * drawn from crypto.getRandomValues. Only its SHA-256 hash is stored.
 */
export function generateTrackingSecret(): string {
  const raw = randomToken(32);
  const groups = raw.match(/.{1,8}/g) ?? [raw];
  return `TRK-${groups.join('-')}`;
}

export async function hashTrackingSecret(secret: string): Promise<string> {
  const encoded = new TextEncoder().encode(secret.trim().toUpperCase());
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Pre-fix builds stored illegal-waste/sewage. Map those legacy slugs to
 * the canonical backend slugs on load so old device-only reports keep
 * filtering/displaying correctly; new submissions never emit them.
 */
const LEGACY_CATEGORY_SLUGS: Record<string, ReportCategorySlug> = {
  'illegal-waste': 'illegal-dumping',
  sewage: 'sewage-overflow',
};

export function normalizeCategorySlug(slug: string): ReportCategorySlug {
  return LEGACY_CATEGORY_SLUGS[slug] ?? (slug as ReportCategorySlug);
}

function cloneDemoReports(): Report[] {
  return JSON.parse(JSON.stringify(INITIAL_DEMO_REPORTS)) as Report[];
}

function loadReportsFromStorage(): Report[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = cloneDemoReports();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return cloneDemoReports();
    // Migration: seeded demo reports are always refreshed from the
    // current seed, so corrections to demo content (e.g. removing named
    // agencies / acknowledged routing) reach existing browsers instead
    // of stale copies living forever in localStorage.
    const freshSeed = new Map(cloneDemoReports().map((r) => [r.id, r]));
    // Migration: reports created by the old build were published
    // unmoderated. Anything that is not a seeded demo report goes back
    // to pending_review with unapproved media.
    return (parsed as Report[]).map((report) => {
      if (report.id.startsWith('rep-demo-')) {
        const fresh = freshSeed.get(report.id);
        if (!fresh) return report;
        // Keep this device's follow-up flags; everything else is seed.
        return {
          ...fresh,
          followUpRequested: report.followUpRequested,
          followUpCount: Math.max(fresh.followUpCount || 0, report.followUpCount || 0),
          lastFollowUpAt: report.lastFollowUpAt ?? fresh.lastFollowUpAt,
          events: [
            ...fresh.events,
            ...(report.events ?? []).filter(
              (e) =>
                e.eventType === 'follow_up_flagged' &&
                !fresh.events.some((fe) => fe.id === e.id)
            ),
          ],
        };
      }
      return {
        ...report,
        categorySlug: normalizeCategorySlug(report.categorySlug),
        visibility: 'pending_review' as const,
        media: (report.media ?? []).map((m) => ({
          ...m,
          isPublic: false,
          moderationStatus: 'pending' as const,
        })),
      };
    });
  } catch {
    return cloneDemoReports();
  }
}

function saveReportsToStorage(reports: Report[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    return true;
  } catch (err) {
    console.warn('Unable to persist reports to localStorage:', err);
    return false;
  }
}

function isPubliclyVisible(report: Report): boolean {
  return report.visibility === 'public' || report.visibility === 'redacted';
}

/**
 * The only shape public pages may receive: grid-snapped location only,
 * no precise GPS/street address, no reporter contact, no tracking-secret
 * hash, no hidden reporter name, only approved public media, and no
 * private event notes.
 */
export function toPublicReport(report: Report): Report {
  return {
    ...report,
    preciseLocation: undefined,
    reporterContact: undefined,
    trackingSecretHash: undefined,
    reporterName: report.hidePublicName ? undefined : report.reporterName,
    media: (report.media ?? []).filter(
      (m) => m.isPublic && m.moderationStatus === 'approved'
    ),
    events: report.events.map((event) => ({ ...event, privateNote: undefined })),
  };
}

export const reportService = {
  /** Public board: seeded demo reports only, as public projections. */
  getPublicReports(): Report[] {
    return loadReportsFromStorage()
      .filter(isPubliclyVisible)
      .map(toPublicReport);
  },

  /**
   * Public lookup by reference. Non-public reports (including every
   * user-submitted report) return undefined, so a direct public URL
   * cannot reach them.
   */
  getPublicReportById(publicId: string): Report | undefined {
    const found = loadReportsFromStorage().find(
      (r) => r.publicId.toUpperCase() === publicId.trim().toUpperCase()
    );
    if (!found || !isPubliclyVisible(found)) return undefined;
    return toPublicReport(found);
  },

  /**
   * Verify a tracking secret against the stored SHA-256 hash.
   * Reports without a stored hash (seeded demo reports, pre-fix
   * reports) can never verify.
   */
  async verifyTrackingSecret(publicId: string, secret: string): Promise<boolean> {
    if (!secret.trim()) return false;
    const found = loadReportsFromStorage().find(
      (r) => r.publicId.toUpperCase() === publicId.trim().toUpperCase()
    );
    if (!found?.trackingSecretHash) return false;
    const candidate = await hashTrackingSecret(secret);
    // Constant-time comparison over the hex digest.
    const expected = found.trackingSecretHash;
    if (candidate.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < candidate.length; i++) {
      diff |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
    }
    return diff === 0;
  },

  /**
   * Owner view of a non-public report, released only when the tracking
   * secret verifies. Returns the full device-local record (including
   * precise location and contact the reporter entered on this device).
   */
  async getOwnReport(
    publicId: string,
    secret: string
  ): Promise<Report | undefined> {
    const verified = await reportService.verifyTrackingSecret(publicId, secret);
    if (!verified) return undefined;
    return loadReportsFromStorage().find(
      (r) => r.publicId.toUpperCase() === publicId.trim().toUpperCase()
    );
  },

  async createReport(data: {
    categorySlug: ReportCategorySlug;
    title: string;
    description: string;
    lat: number;
    lng: number;
    streetAddress?: string;
    generalArea: string;
    state: string;
    lga?: string;
    postcodeRaw?: string;
    hidePublicName: boolean;
    reporterName?: string;
    reporterContact?: string;
    photoUrl?: string;
    photoAlt?: string;
  }): Promise<{ report: Report; trackingSecret: string }> {
    const all = loadReportsFromStorage();

    let publicId = generatePublicId();
    while (all.some((r) => r.publicId === publicId)) {
      publicId = generatePublicId();
    }
    const trackingSecret = generateTrackingSecret();
    const trackingSecretHash = await hashTrackingSecret(trackingSecret);
    const snapped = snapToPublicGrid(data.lat, data.lng);

    const category = REPORT_CATEGORIES.find((c) => c.slug === data.categorySlug);
    const categoryTitle = category ? category.title : 'Environmental Hazard';

    const now = new Date().toISOString();

    const newReport: Report = {
      id: `rep-${Date.now()}-${randomToken(8).toLowerCase()}`,
      publicId,
      trackingSecretHash,
      categorySlug: data.categorySlug,
      categoryTitle,
      title: data.title,
      description: data.description,
      status: 'submitted',
      // Never published unmoderated. There is no moderator and no
      // backend in this demo, so the report stays private on this
      // device, pending a review process that does not exist yet.
      visibility: 'pending_review',
      preciseLocation: {
        lat: data.lat,
        lng: data.lng,
        streetAddress: data.streetAddress,
      },
      publicLocation: {
        lat: snapped.lat,
        lng: snapped.lng,
        generalArea: data.generalArea,
        state: data.state,
        lga: data.lga,
      },
      postcodeRaw: data.postcodeRaw,
      postcodeStatus: data.postcodeRaw ? 'unavailable' : 'not_checked',
      postcodeNotes: data.postcodeRaw
        ? 'Postcode not verified - Official NIPOST API integration gated pending partner credentials.'
        : undefined,
      hidePublicName: data.hidePublicName,
      // A hidden name is not stored at all. Contact, if given, is kept
      // only in this browser with the report; it is never transmitted
      // and no notifications can be sent in this demo.
      reporterName: data.hidePublicName ? undefined : data.reporterName,
      reporterContact: data.reporterContact,
      // No photo supplied means no photo attached. Never substitute a
      // sample image as evidence.
      media: data.photoUrl
        ? [
            {
              id: `med-${Date.now()}-${randomToken(6).toLowerCase()}`,
              url: data.photoUrl,
              alt: data.photoAlt || data.title,
              isPublic: false,
              moderationStatus: 'pending',
            },
          ]
        : [],
      suggestedAgency: {
        id: 'auth-none',
        name: 'Not routed — demonstration only, no agency receives this report',
        category: 'environmental_protection',
        jurisdiction: data.state,
        routingState: 'suggested',
      },
      followUpRequested: false,
      followUpCount: 0,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      events: [
        {
          id: `ev-${Date.now()}-1`,
          reportId: publicId,
          eventType: 'submission_created',
          toStatus: 'submitted',
          actorLabel: data.hidePublicName
            ? 'Citizen Reporter (Name withheld)'
            : data.reporterName || 'Citizen Reporter',
          actorType: 'citizen',
          publicNote:
            'Demonstration report saved only on this device. It has not been transmitted to CivicAlert or any agency and is not published.',
          createdAt: now,
        },
      ],
    };

    all.unshift(newReport);
    if (!saveReportsToStorage(all)) {
      throw new Error(
        'This report could not be saved on this device (browser storage is full or unavailable). Nothing was recorded.'
      );
    }

    return {
      report: newReport,
      trackingSecret,
    };
  },

  /**
   * Community follow-up flag. Public (seeded demo) reports only;
   * non-public reports cannot be flagged or reached this way. This
   * records a marker in this browser only — nothing is sent anywhere.
   */
  requestFollowUp(
    publicId: string,
    note?: string
  ): { success: boolean; message: string; report?: Report } {
    const all = loadReportsFromStorage();
    const idx = all.findIndex(
      (r) => r.publicId.toUpperCase() === publicId.trim().toUpperCase()
    );
    if (idx === -1 || !isPubliclyVisible(all[idx])) {
      return { success: false, message: 'Report not found' };
    }

    // Abuse control (device-local, demo-grade): one follow-up flag per
    // report per device per 24 hours. Repeat clicks neither inflate the
    // count nor flood the event log. Real rate limiting needs a backend.
    const flagKey = publicId.trim().toUpperCase();
    let flags: Record<string, number> = {};
    try {
      flags = JSON.parse(localStorage.getItem(FOLLOW_UP_KEY) ?? '{}') as Record<
        string,
        number
      >;
    } catch {
      flags = {};
    }
    const lastFlagAt = flags[flagKey];
    if (lastFlagAt && Date.now() - lastFlagAt < FOLLOW_UP_COOLDOWN_MS) {
      return {
        success: false,
        message:
          'You already flagged this report for follow-up on this device in the last 24 hours, so it was not counted again.',
        report: toPublicReport(all[idx]),
      };
    }

    const report = all[idx];
    const now = new Date().toISOString();

    const newEvent: ReportEvent = {
      id: `ev-${Date.now()}-followup`,
      reportId: report.id,
      eventType: 'follow_up_flagged',
      toStatus: report.status,
      actorLabel: 'Citizen Community Follow-up',
      actorType: 'citizen',
      publicNote:
        note ||
        'Community member flagged this demonstration incident for follow-up in this browser.',
      createdAt: now,
    };

    report.followUpRequested = true;
    report.followUpCount = (report.followUpCount || 0) + 1;
    report.lastFollowUpAt = now;
    report.updatedAt = now;
    report.events.push(newEvent);

    all[idx] = report;
    if (!saveReportsToStorage(all)) {
      return {
        success: false,
        message:
          'The follow-up flag could not be saved on this device (browser storage is full or unavailable). Nothing was recorded.',
      };
    }
    try {
      flags[flagKey] = Date.now();
      localStorage.setItem(FOLLOW_UP_KEY, JSON.stringify(flags));
    } catch {
      // Cooldown record is best-effort; the flag itself is saved.
    }

    return {
      success: true,
      message:
        'Follow-up flag recorded in this browser only. In this demonstration nothing is transmitted to CivicAlert or any agency.',
      report: toPublicReport(report),
    };
  },

  // NOTE: there is deliberately no status-transition method. Status
  // changes require an authenticated moderator/agency backend, which
  // does not exist yet; no public page may mutate report status.

};
