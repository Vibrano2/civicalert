import { describe, it, expect } from 'vitest';
import { REPORT_CATEGORIES } from '../data/categories';
import { INITIAL_DEMO_REPORTS } from '../data/demoReports';
import { reportSchema } from '../pages/ReportIssue';
import { buildReportFormData } from '../services/publicData';
import { normalizeCategorySlug } from '../services/reportService';

/**
 * Regression (slice 12): web used illegal-waste/sewage (5 categories)
 * while the API only accepts the canonical PRD/backend slugs below, so
 * live submissions were rejected with invalid_category. This list is
 * the contract: backend PHASE1_CATEGORIES in backend/core/models.py.
 */
const CANONICAL_BACKEND_SLUGS = [
  'illegal-dumping',
  'blocked-drainage',
  'flooding',
  'sewage-overflow',
  'water-pollution',
  'other-environmental',
];

const validWizardPayload = {
  title: 'Hazard on our street',
  description: 'A detailed description that exceeds the minimum length.',
  state: 'Lagos',
  generalArea: 'Yaba',
  lat: 6.5244,
  lng: 3.3792,
  consent: true,
};

describe('canonical category slugs (web/API contract)', () => {
  it('web category data is exactly the six backend slugs', () => {
    expect(REPORT_CATEGORIES.map((c) => c.slug).sort()).toEqual(
      [...CANONICAL_BACKEND_SLUGS].sort()
    );
  });

  it('every web category produces an API-accepted submit payload shape', () => {
    for (const category of REPORT_CATEGORIES) {
      // Wizard validation accepts it...
      const parsed = reportSchema.safeParse({
        ...validWizardPayload,
        categorySlug: category.slug,
      });
      expect(parsed.success, category.slug).toBe(true);
      // ...and the multipart body sends it as `category`, the field the
      // backend looks up by slug (invalid_category when unknown).
      const form = buildReportFormData({
        categorySlug: category.slug,
        title: validWizardPayload.title,
        description: validWizardPayload.description,
        lat: validWizardPayload.lat,
        lng: validWizardPayload.lng,
        state: validWizardPayload.state,
        hidePublicName: true,
      });
      expect(CANONICAL_BACKEND_SLUGS).toContain(form.get('category'));
      expect(form.get('category')).toBe(category.slug);
    }
  });

  it('legacy pre-fix slugs are rejected by the wizard schema', () => {
    for (const legacy of ['illegal-waste', 'sewage']) {
      const parsed = reportSchema.safeParse({
        ...validWizardPayload,
        categorySlug: legacy,
      });
      expect(parsed.success, legacy).toBe(false);
    }
  });

  it('demo seed reports only use canonical slugs (demo mode stays working)', () => {
    for (const report of INITIAL_DEMO_REPORTS) {
      expect(CANONICAL_BACKEND_SLUGS).toContain(report.categorySlug);
    }
  });

  it('stored legacy device reports are migrated to canonical slugs', () => {
    expect(normalizeCategorySlug('illegal-waste')).toBe('illegal-dumping');
    expect(normalizeCategorySlug('sewage')).toBe('sewage-overflow');
    expect(normalizeCategorySlug('flooding')).toBe('flooding');
  });
});
