import { Report, ReportStatus, ReportEvent, ReportCategorySlug } from '../types';
import { INITIAL_DEMO_REPORTS } from '../data/demoReports';
import { REPORT_CATEGORIES } from '../data/categories';

const STORAGE_KEY = 'civicalert_reports_store_v1';

// Helper to simulate a secure ~200-metre grid snapping for public coordinates
export function snapToPublicGrid(lat: number, lng: number): { lat: number; lng: number } {
  // ~200 metres is roughly 0.0018 degrees latitude and longitude at equator
  const GRID_SIZE = 0.002;
  const snappedLat = Math.round(lat / GRID_SIZE) * GRID_SIZE;
  const snappedLng = Math.round(lng / GRID_SIZE) * GRID_SIZE;
  return {
    lat: Number(snappedLat.toFixed(4)),
    lng: Number(snappedLng.toFixed(4)),
  };
}

// Generate a random, non-sequential public report ID e.g. "CA-2026-8941"
export function generatePublicId(): string {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `CA-2026-${randomNum}`;
}

// Generate a mock cryptographic tracking token for client review
export function generateTrackingSecret(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz';
  let token = 'TRK-';
  for (let i = 0; i < 24; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

function loadReportsFromStorage(): Report[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_REPORTS));
      return INITIAL_DEMO_REPORTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_DEMO_REPORTS;
  } catch {
    return INITIAL_DEMO_REPORTS;
  }
}

function saveReportsToStorage(reports: Report[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
  } catch (err) {
    console.warn('Unable to persist reports to localStorage:', err);
  }
}

export const reportService = {
  getPublicReports(): Report[] {
    const all = loadReportsFromStorage();
    // Public projection: only reports that are approved for public visibility
    return all.filter(r => r.visibility === 'public' || r.visibility === 'redacted');
  },

  getAllReports(): Report[] {
    return loadReportsFromStorage();
  },

  getReportByPublicId(publicId: string): Report | undefined {
    const all = loadReportsFromStorage();
    return all.find(r => r.publicId.toUpperCase() === publicId.trim().toUpperCase());
  },

  createReport(data: {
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
  }): { report: Report; trackingSecret: string } {
    const all = loadReportsFromStorage();
    const publicId = generatePublicId();
    const trackingSecret = generateTrackingSecret();
    const snapped = snapToPublicGrid(data.lat, data.lng);

    const category = REPORT_CATEGORIES.find(c => c.slug === data.categorySlug);
    const categoryTitle = category ? category.title : 'Environmental Hazard';

    const now = new Date().toISOString();

    const newReport: Report = {
      id: `rep-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      publicId,
      categorySlug: data.categorySlug,
      categoryTitle,
      title: data.title,
      description: data.description,
      status: 'submitted',
      visibility: 'public', // In demo mode, show on public board for immediate demonstration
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
      reporterName: data.hidePublicName ? undefined : data.reporterName,
      reporterContact: undefined, // Stripped from public object
      media: data.photoUrl ? [
        {
          id: `med-${Date.now()}`,
          url: data.photoUrl,
          alt: data.photoAlt || data.title,
          isPublic: true,
          moderationStatus: 'approved',
        }
      ] : [],
      suggestedAgency: {
        id: 'auth-pending',
        name: 'Pending CivicAlert Moderator Routing',
        category: 'environmental_protection',
        jurisdiction: data.state,
        routingState: 'suggested',
      },
      followUpRequested: false,
      followUpCount: 0,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
      events: [
        {
          id: `ev-${Date.now()}-1`,
          reportId: publicId,
          eventType: 'submission_created',
          toStatus: 'submitted',
          actorLabel: data.hidePublicName ? 'Citizen Reporter (Name withheld)' : (data.reporterName || 'Citizen Reporter'),
          actorType: 'citizen',
          publicNote: 'Demonstration report logged locally. Waiting for moderator verification in a production system.',
          createdAt: now,
        },
      ],
    };

    all.unshift(newReport);
    saveReportsToStorage(all);

    return {
      report: newReport,
      trackingSecret,
    };
  },

  requestFollowUp(publicId: string, note?: string): { success: boolean; message: string; report?: Report } {
    const all = loadReportsFromStorage();
    const idx = all.findIndex(r => r.publicId.toUpperCase() === publicId.trim().toUpperCase());
    if (idx === -1) {
      return { success: false, message: 'Report not found' };
    }

    const report = all[idx];
    const now = new Date().toISOString();

    // Add follow-up event
    const newEvent: ReportEvent = {
      id: `ev-${Date.now()}-followup`,
      reportId: report.id,
      eventType: 'follow_up_flagged',
      toStatus: report.status,
      actorLabel: 'Citizen Community Follow-up',
      actorType: 'citizen',
      publicNote: note || 'Community member flagged this incident for review. CivicAlert follow-up requested.',
      createdAt: now,
    };

    report.followUpRequested = true;
    report.followUpCount = (report.followUpCount || 0) + 1;
    report.lastFollowUpAt = now;
    report.updatedAt = now;
    report.events.push(newEvent);

    all[idx] = report;
    saveReportsToStorage(all);

    return {
      success: true,
      message: 'Follow-up flag recorded. This adds an internal review marker for CivicAlert team oversight.',
      report,
    };
  },

  // Authority demonstration transition
  updateReportStatus(
    publicId: string,
    newStatus: ReportStatus,
    note: string,
    actorLabel: string,
    evidenceUrl?: string
  ): { success: boolean; report?: Report } {
    const all = loadReportsFromStorage();
    const idx = all.findIndex(r => r.publicId.toUpperCase() === publicId.trim().toUpperCase());
    if (idx === -1) return { success: false };

    const report = all[idx];
    const oldStatus = report.status;
    const now = new Date().toISOString();

    const newEvent: ReportEvent = {
      id: `ev-${Date.now()}-status`,
      reportId: report.id,
      eventType: `status_changed_to_${newStatus}`,
      fromStatus: oldStatus,
      toStatus: newStatus,
      actorLabel,
      actorType: 'pilot_agency',
      publicNote: note,
      evidenceUrl,
      evidenceLabel: evidenceUrl ? 'Inspection and Action Evidence' : undefined,
      createdAt: now,
    };

    report.status = newStatus;
    report.updatedAt = now;
    report.events.push(newEvent);

    all[idx] = report;
    saveReportsToStorage(all);

    return { success: true, report };
  },

  resetToDemo(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DEMO_REPORTS));
    } catch (e) {
      console.error(e);
    }
  }
};
