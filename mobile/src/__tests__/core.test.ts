import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_DRAFT,
  apiErrorText,
  apiUrl,
  errorFromResponse,
  externalMapsUrl,
  hasRole,
  normalizeBaseUrl,
  outsideNigeria,
  parseCoordinate,
  reportFormFields,
  statusLabel,
  validateEmail,
  validatePassword,
  validateReport,
  validateReportStep,
  validateTracking,
} from '../lib/core.ts';

const validDraft = {
  ...EMPTY_DRAFT,
  category: 'illegal-dumping',
  title: 'Refuse heap blocking gutter',
  description: 'A large refuse heap has blocked the gutter for two weeks now.',
  lat: '6.5244',
  lng: '3.3792',
  state: 'Lagos',
  consent: true,
};

test('base url normalization and api url', () => {
  assert.equal(normalizeBaseUrl(' https://api.example.com/// '), 'https://api.example.com');
  assert.equal(normalizeBaseUrl(undefined), '');
  assert.equal(apiUrl('https://api.example.com/', '/public/stats/'), 'https://api.example.com/api/v1/public/stats/');
  assert.equal(apiUrl('https://api.example.com', 'health/'), 'https://api.example.com/api/v1/health/');
});

test('error mapping keeps backend code and message', () => {
  const err = errorFromResponse(503, { code: 'otp_unconfigured', message: 'Email is not configured.' });
  assert.equal(err.status, 503);
  assert.equal(err.code, 'otp_unconfigured');
  assert.equal(apiErrorText(err), 'Email is not configured.');
  assert.equal(errorFromResponse(500, null).message, 'Request failed (500).');
  assert.equal(apiErrorText(new Error('boom')), 'boom');
  assert.equal(apiErrorText(null), 'Something went wrong. Please try again.');
});

test('role checks', () => {
  const user = {
    id: 1,
    email: 'a@b.co',
    displayName: '',
    emailVerified: true,
    roles: [{ role: 'moderator' as const, scopeState: 'Lagos', scopeLga: '', categories: [] }],
    totpEnrolled: true,
  };
  assert.equal(hasRole(user, 'moderator', 'admin'), true);
  assert.equal(hasRole(user, 'admin'), false);
  assert.equal(hasRole(null, 'admin'), false);
});

test('coordinates', () => {
  assert.equal(parseCoordinate('6.5244', -90, 90), 6.5244);
  assert.equal(parseCoordinate('91', -90, 90), null);
  assert.equal(parseCoordinate('', -90, 90), null);
  assert.equal(parseCoordinate('abc', -180, 180), null);
  assert.equal(outsideNigeria(6.5244, 3.3792), false);
  assert.equal(outsideNigeria(51.5, -0.12), true);
});

test('wizard validation per step', () => {
  assert.deepEqual(validateReport(validDraft), []);
  assert.ok(validateReportStep(0, EMPTY_DRAFT).length > 0);
  assert.ok(validateReportStep(1, { ...validDraft, lat: '999' }).some((e) => e.includes('Latitude')));
  assert.ok(validateReportStep(1, { ...validDraft, state: '' }).some((e) => e.includes('state')));
  assert.ok(validateReportStep(2, { ...validDraft, description: 'short' }).length > 0);
  assert.ok(
    validateReportStep(2, { ...validDraft, description: 'x'.repeat(4001) }).some((e) => e.includes('too long')),
  );
  assert.ok(
    validateReportStep(2, {
      ...validDraft,
      description: 'see https://a.example https://b.example https://c.example https://d.example ok',
    }).some((e) => e.includes('links')),
  );
  assert.ok(validateReportStep(3, { ...validDraft, postcode: '123' }).some((e) => e.includes('6 digits')));
  assert.deepEqual(validateReportStep(3, { ...validDraft, postcode: '100001' }), []);
  assert.ok(
    validateReportStep(3, { ...validDraft, hidePublicName: false, reporterName: '' }).length > 0,
  );
  assert.ok(validateReportStep(4, { ...validDraft, consent: false }).length > 0);
});

test('report form fields match backend contract', () => {
  const fields = Object.fromEntries(reportFormFields(validDraft, 'mobile-v1'));
  assert.equal(fields.category, 'illegal-dumping');
  assert.equal(fields.lat, '6.5244');
  assert.equal(fields.hidePublicName, 'true');
  assert.equal(fields.consentVersion, 'mobile-v1');
  assert.equal(fields.website, ''); // honeypot
  assert.equal('reporterName' in fields, false); // hidden name never sent
  const named = Object.fromEntries(
    reportFormFields({ ...validDraft, hidePublicName: false, reporterName: 'Ada', postcode: '100001' }, 'mobile-v1'),
  );
  assert.equal(named.reporterName, 'Ada');
  assert.equal(named.postcode, '100001');
});

test('auth + tracking validation', () => {
  assert.equal(validateEmail('a@b.co'), true);
  assert.equal(validateEmail('nope'), false);
  assert.equal(validatePassword('short'), 'Password must be at least 10 characters.');
  assert.equal(validatePassword('long-enough-password'), null);
  assert.deepEqual(validateTracking('CA-2026-ABCD1234', 'TRK-XXXX-YYYY'), []);
  assert.ok(validateTracking('hello', 'x').length === 2);
});

test('labels and maps url', () => {
  assert.equal(statusLabel('under_review'), 'Under review');
  assert.equal(statusLabel('closed_unverified'), 'Closed (unverified)');
  assert.ok(externalMapsUrl(6.52, 3.38).includes('query=6.52,3.38'));
});
