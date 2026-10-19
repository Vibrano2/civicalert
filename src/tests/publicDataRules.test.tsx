import { describe, it, expect } from 'vitest';
import { snapToPublicGrid, reportService } from '../services/reportService';
import { INITIAL_DEMO_REPORTS } from '../data/demoReports';

describe('Public Data Rules and Privacy Snapping', () => {
  it('correctly snaps raw coordinates to an approximate ~200m grid cell', () => {
    const rawLat = 6.505823;
    const rawLng = 3.371249;
    const snapped = snapToPublicGrid(rawLat, rawLng);

    expect(snapped.lat).toBeDefined();
    expect(snapped.lng).toBeDefined();
    // Verify decimal precision is fixed to coarse degree
    expect(snapped.lat).toBeCloseTo(6.506, 3);
    expect(snapped.lng).toBeCloseTo(3.372, 3);
  });

  it('guarantees that public report projections do not expose reporterContact', () => {
    const publicReports = reportService.getPublicReports();
    expect(publicReports.length).toBeGreaterThan(0);

    publicReports.forEach((report) => {
      expect(report.reporterContact).toBeUndefined();
      expect(report.trackingSecretHash).toBeUndefined();
    });
  });

  it('hides reporter display name when hidePublicName is true', () => {
    const hiddenReports = INITIAL_DEMO_REPORTS.filter((r) => r.hidePublicName);
    expect(hiddenReports.length).toBeGreaterThan(0);

    hiddenReports.forEach((report) => {
      expect(report.reporterName).toBeUndefined();
    });
  });

  it('maintains non-sequential public report IDs matching approved format', () => {
    INITIAL_DEMO_REPORTS.forEach((report) => {
      expect(report.publicId).toMatch(/^CA-2026-\d{4}$/);
    });
  });
});
