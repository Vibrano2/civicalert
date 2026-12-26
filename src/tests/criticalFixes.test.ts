import { describe, it, expect, beforeEach } from 'vitest';
import {
  reportService,
  generatePublicId,
  toPublicReport,
} from '../services/reportService';
import { Report } from '../types';

const baseInput = {
  categorySlug: 'blocked-drainage' as const,
  title: 'Blocked drainage channel near the market',
  description: 'Plastic waste is blocking the drainage channel and water is pooling.',
  lat: 6.505823,
  lng: 3.371249,
  streetAddress: '12 Example Street',
  generalArea: 'Yaba Axis',
  state: 'Lagos',
  hidePublicName: true,
};

describe('Critical fixes: demo honesty and privacy', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('attaches no photo when none is supplied (no fabricated evidence)', async () => {
    const { report } = await reportService.createReport({ ...baseInput });
    expect(report.media).toEqual([]);
  });

  it('keeps a supplied photo private and unapproved', async () => {
    const { report } = await reportService.createReport({
      ...baseInput,
      photoUrl: 'data:image/jpeg;base64,AAAA',
    });
    expect(report.media).toHaveLength(1);
    expect(report.media[0].isPublic).toBe(false);
    expect(report.media[0].moderationStatus).toBe('pending');
  });

  it('does not publish new reports to the public board or public URL', async () => {
    const { report } = await reportService.createReport({ ...baseInput });
    expect(report.visibility).toBe('pending_review');
    expect(
      reportService.getPublicReports().some((r) => r.publicId === report.publicId)
    ).toBe(false);
    expect(reportService.getPublicReportById(report.publicId)).toBeUndefined();
    // Seeded demo reports remain the only public ones.
    expect(reportService.getPublicReports().every((r) => r.isDemo)).toBe(true);
  });

  it('returns old unmoderated user reports to pending on load', () => {
    const legacy = {
      id: 'rep-123-old',
      publicId: 'CA-2026-1234',
      categorySlug: 'sewage-overflow',
      categoryTitle: 'Sewage',
      title: 'Legacy report',
      description: 'Created by the old build and published unmoderated.',
      status: 'submitted',
      visibility: 'public',
      publicLocation: { lat: 6.5, lng: 3.37, generalArea: 'Yaba', state: 'Lagos' },
      hidePublicName: true,
      media: [
        {
          id: 'med-old',
          url: '/assets/photos/demo-report-drainage.png',
          alt: 'old',
          isPublic: true,
          moderationStatus: 'approved',
        },
      ],
      followUpRequested: false,
      followUpCount: 0,
      isDemo: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      events: [],
    };
    localStorage.setItem('civicalert_reports_store_v1', JSON.stringify([legacy]));
    expect(reportService.getPublicReports()).toEqual([]);
    expect(reportService.getPublicReportById('CA-2026-1234')).toBeUndefined();
  });

  it('exposes no unauthenticated status-transition or all-reports path', () => {
    const service = reportService as unknown as Record<string, unknown>;
    expect(service.updateReportStatus).toBeUndefined();
    expect(service.getAllReports).toBeUndefined();
    expect(service.getReportByPublicId).toBeUndefined();
  });

  it('refuses follow-up flags on non-public reports', async () => {
    const { report } = await reportService.createReport({ ...baseInput });
    const res = reportService.requestFollowUp(report.publicId);
    expect(res.success).toBe(false);
  });

  it('verifies the tracking secret against its stored hash only', async () => {
    const { report, trackingSecret } = await reportService.createReport({
      ...baseInput,
    });

    // Only a SHA-256 hash is stored, never the secret itself.
    expect(report.trackingSecretHash).toMatch(/^[0-9a-f]{64}$/);
    expect(report.trackingSecretHash).not.toContain(trackingSecret);
    const stored = localStorage.getItem('civicalert_reports_store_v1') ?? '';
    expect(stored).not.toContain(trackingSecret);

    await expect(
      reportService.verifyTrackingSecret(report.publicId, trackingSecret)
    ).resolves.toBe(true);
    await expect(
      reportService.verifyTrackingSecret(report.publicId, 'TRK-WRONGWRONGWRONGWRONGWRONGWRONG')
    ).resolves.toBe(false);
    // No prefix/length shortcut: any long TRK- input must fail.
    await expect(
      reportService.verifyTrackingSecret(report.publicId, 'TRK-anything-long-enough')
    ).resolves.toBe(false);
    await expect(
      reportService.verifyTrackingSecret(report.publicId, '')
    ).resolves.toBe(false);

    await expect(
      reportService.getOwnReport(report.publicId, trackingSecret)
    ).resolves.toMatchObject({ publicId: report.publicId });
    await expect(
      reportService.getOwnReport(report.publicId, 'TRK-WRONGWRONGWRONGWRONGWRONGWRONG')
    ).resolves.toBeUndefined();
  });

  it('never verifies a secret for seeded demo reports (no stored hash)', async () => {
    await expect(
      reportService.verifyTrackingSecret('CA-2026-8194', 'TRK-WHATEVERWHATEVERWHATEVERWHATEVER')
    ).resolves.toBe(false);
  });

  it('generates wide-entropy, unique public IDs', () => {
    const ids = new Set(Array.from({ length: 200 }, () => generatePublicId()));
    expect(ids.size).toBe(200);
    ids.forEach((id) => expect(id).toMatch(/^CA-\d{4}-[A-Z2-9]{8}$/));
  });

  it('public projection carries no precise GPS, contact, hash, or hidden name', async () => {
    const { report } = await reportService.createReport({
      ...baseInput,
      reporterName: 'Should Not Be Stored',
      reporterContact: 'person@example.com',
    });
    // Hidden name is not stored; contact is device-local only.
    expect(report.reporterName).toBeUndefined();
    expect(report.reporterContact).toBe('person@example.com');

    const projection = toPublicReport(report);
    expect(projection.preciseLocation).toBeUndefined();
    expect(projection.reporterContact).toBeUndefined();
    expect(projection.trackingSecretHash).toBeUndefined();
    expect(projection.reporterName).toBeUndefined();
    // Public location is grid-snapped, not the precise pin.
    expect(projection.publicLocation.lat).not.toBe(baseInput.lat);
    expect(projection.publicLocation.lng).not.toBe(baseInput.lng);

    reportService.getPublicReports().forEach((publicReport: Report) => {
      expect(publicReport.preciseLocation).toBeUndefined();
      expect(publicReport.reporterContact).toBeUndefined();
      expect(publicReport.trackingSecretHash).toBeUndefined();
      publicReport.media.forEach((m) => {
        expect(m.isPublic).toBe(true);
        expect(m.moderationStatus).toBe('approved');
      });
    });
  });
});
