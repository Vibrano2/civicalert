import { describe, it, expect, beforeEach } from 'vitest';
import { reportService } from '../services/reportService';
import { validatePhotoFile } from '../services/imageProcessing';
import { INITIAL_DEMO_REPORTS } from '../data/demoReports';
import { reportSchema } from '../pages/ReportIssue';
import { NIGERIAN_STATES } from '../data/nigerianStates';

const validForm = {
  categorySlug: 'blocked-drainage' as const,
  title: 'Blocked Drainage on Main Rd',
  description: 'A detailed description that exceeds the fifteen character minimum.',
  state: 'Kano',
  generalArea: 'Sabon Gari',
  lat: 12.0,
  lng: 8.52,
  consent: true,
};

describe('High fixes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('H7: demo data names no real agency and claims no acknowledgement', () => {
    const serialized = JSON.stringify(INITIAL_DEMO_REPORTS);
    expect(serialized).not.toMatch(/LAWMA|LASEPA/);
    INITIAL_DEMO_REPORTS.forEach((report) => {
      expect(report.suggestedAgency?.routingState).toBe('suggested');
      expect(report.suggestedAgency?.acknowledgedAt).toBeUndefined();
      expect(report.suggestedAgency?.name).toMatch(/Potential receiving authority/);
      report.events.forEach((event) => {
        expect(event.actorType).not.toBe('pilot_agency');
        expect(event.actorType).not.toBe('civicalert_moderator');
      });
    });
    const resolved = INITIAL_DEMO_REPORTS.find((r) => r.status === 'resolved');
    expect(resolved?.events.at(-1)?.publicNote).toMatch(/Illustrative demo outcome/);
  });

  it('H7: stale seeded demo data in storage is refreshed to corrected seed', () => {
    const stale = JSON.parse(JSON.stringify(INITIAL_DEMO_REPORTS));
    stale[1].suggestedAgency = {
      id: 'auth-lawma',
      name: 'Lagos State Waste Management Authority (LAWMA Commercial Operations)',
      category: 'waste_management',
      jurisdiction: 'Lagos State',
      routingState: 'acknowledged',
      acknowledgedAt: '2026-10-11T09:00:00Z',
    };
    localStorage.setItem('civicalert_reports_store_v1', JSON.stringify(stale));
    const publicReports = reportService.getPublicReports();
    expect(JSON.stringify(publicReports)).not.toMatch(/LAWMA/);
    expect(
      publicReports.every((r) => r.suggestedAgency?.routingState !== 'acknowledged')
    ).toBe(true);
  });

  it('H8: follow-up flag is rate-limited per report per device', () => {
    const target = INITIAL_DEMO_REPORTS[0];
    const before = reportService.getPublicReportById(target.publicId);
    const first = reportService.requestFollowUp(target.publicId);
    expect(first.success).toBe(true);
    expect(first.report?.followUpCount).toBe((before?.followUpCount ?? 0) + 1);

    const second = reportService.requestFollowUp(target.publicId);
    expect(second.success).toBe(false);
    expect(second.message).toMatch(/already flagged/i);
    expect(second.report?.followUpCount).toBe(first.report?.followUpCount);

    // After the 24h cooldown the same device may flag again.
    const flags = JSON.parse(
      localStorage.getItem('civicalert_followup_flags_v1') ?? '{}'
    );
    flags[target.publicId] = Date.now() - 25 * 60 * 60 * 1000;
    localStorage.setItem('civicalert_followup_flags_v1', JSON.stringify(flags));
    const third = reportService.requestFollowUp(target.publicId);
    expect(third.success).toBe(true);
    expect(third.report?.followUpCount).toBe((first.report?.followUpCount ?? 0) + 1);
  });

  it('H5: photo validation checks magic bytes, type, and size', async () => {
    const pngHeader = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const realPng = new File([pngHeader], 'photo.png', { type: 'image/png' });
    await expect(validatePhotoFile(realPng)).resolves.toMatchObject({ ok: true });

    // Renamed text file labelled as PNG is rejected.
    const fakePng = new File(['not an image at all'], 'photo.png', {
      type: 'image/png',
    });
    await expect(validatePhotoFile(fakePng)).resolves.toMatchObject({ ok: false });

    // Genuine PNG bytes with a mismatched declared type are rejected.
    const mismatched = new File([pngHeader], 'photo.jpg', { type: 'image/jpeg' });
    await expect(validatePhotoFile(mismatched)).resolves.toMatchObject({ ok: false });

    const wrongType = new File([pngHeader], 'photo.gif', { type: 'image/gif' });
    await expect(validatePhotoFile(wrongType)).resolves.toMatchObject({ ok: false });

    const oversize = new File(
      [new Uint8Array(5 * 1024 * 1024 + 1)],
      'photo.png',
      { type: 'image/png' }
    );
    const oversizeResult = await validatePhotoFile(oversize);
    expect(oversizeResult.ok).toBe(false);
    if (!oversizeResult.ok) expect(oversizeResult.error).toMatch(/5MB/);
  });

  it('H6: schema requires explicit pin, consent, and name when not hidden', () => {
    expect(reportSchema.safeParse(validForm).success).toBe(true);
    expect(
      reportSchema.safeParse({ ...validForm, lat: undefined, lng: undefined }).success
    ).toBe(false);
    expect(reportSchema.safeParse({ ...validForm, consent: false }).success).toBe(
      false
    );
    expect(
      reportSchema.safeParse({ ...validForm, hidePublicName: false }).success
    ).toBe(false);
    expect(
      reportSchema.safeParse({
        ...validForm,
        hidePublicName: false,
        reporterName: 'Adaeze',
      }).success
    ).toBe(true);
    expect(reportSchema.safeParse({ ...validForm, state: '' }).success).toBe(false);
    expect(NIGERIAN_STATES).toHaveLength(37);
  });

  it('H4: reporter contact is kept device-local and never in public projection', async () => {
    const { report } = await reportService.createReport({
      categorySlug: 'sewage-overflow',
      title: 'Sewage overflow near the junction',
      description: 'Effluent is pooling across the walkway near the junction.',
      lat: 6.5,
      lng: 3.37,
      generalArea: 'Yaba',
      state: 'Lagos',
      hidePublicName: true,
      reporterContact: 'person@example.com',
    });
    expect(report.reporterContact).toBe('person@example.com');
    expect(reportService.getPublicReportById(report.publicId)).toBeUndefined();
    expect(JSON.stringify(reportService.getPublicReports())).not.toContain(
      'person@example.com'
    );
  });
});
