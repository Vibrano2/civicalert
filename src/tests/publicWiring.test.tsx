import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { api, setToken } from '../services/apiClient';
import {
  buildReportFormData,
  projectionToReport,
} from '../services/publicData';
import { AuthProvider } from '../services/auth';
import { ReportIssuePage } from '../pages/ReportIssue';
import { TrackReportPage } from '../pages/TrackReport';
import { PublicReportsPage } from '../pages/PublicReports';
import { ReportDetailsPage } from '../pages/ReportDetails';
import { PilotRequestPage } from '../pages/PilotRequest';
import { ContactPage } from '../pages/Contact';
import { PublicStatsSection } from '../pages/Home/PublicStatsSection';
import { RegisterPage, MyReportsPage } from '../pages/Account';

const API = 'https://api.example.test';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const publicProjection = {
  publicId: 'CA-2026-LIVE1',
  category: { slug: 'flooding', label: 'Flooding' },
  title: 'Street flooded after rain',
  description: 'Water covers the road.',
  status: 'under_review',
  state: 'Lagos',
  lga: 'Ikeja',
  publicLocation: { lat: 6.6, lng: 3.34 },
  locationPrecision: 'grid',
  postcodeStatus: 'not_checked',
  reporterName: null,
  isDemo: false,
  media: [],
  events: [
    {
      eventType: 'created',
      fromStatus: null,
      toStatus: 'submitted',
      actorLabel: 'Reporter (guest)',
      sourceType: 'reporter',
      publicNote: 'Report received by CivicAlert.',
      occurredAt: '2026-12-25T10:00:00Z',
    },
  ],
  createdAt: '2026-12-25T10:00:00Z',
  publishedAt: '2026-12-25T12:00:00Z',
};

const reporterProjection = {
  ...publicProjection,
  visibility: 'pending_review',
  publishedAt: null,
  preciseLocation: { lat: 6.601, lng: 3.341 },
  address: 'Yaba — near bus stop',
  hidePublicName: true,
};

beforeEach(() => {
  window.localStorage.clear();
  setToken(null);
  Object.defineProperty(window.navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (success: (pos: unknown) => void) =>
        success({ coords: { latitude: 6.5244, longitude: 3.3792, accuracy: 12 } }),
    },
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  window.localStorage.clear();
  setToken(null);
});

async function driveWizardToReview() {
  fireEvent.click(screen.getByText('Continue to Evidence'));
  await screen.findByText('Step 2: Add Photo Evidence');
  fireEvent.click(screen.getByText('Continue to Location'));
  await screen.findByText('Step 3: Set Location');
  fireEvent.change(screen.getByLabelText(/State/i), { target: { value: 'Lagos' } });
  fireEvent.change(screen.getByLabelText(/General Area/i), { target: { value: 'Yaba axis' } });
  fireEvent.click(screen.getByText(/Use My GPS Location/i));
  await waitFor(() => expect(screen.getByText(/Pin set at/i)).toBeInTheDocument());
  fireEvent.click(screen.getByText('Continue to Description'));
  await screen.findByText('Step 4: Describe the Issue');
  fireEvent.change(screen.getByLabelText(/Short Title/i), {
    target: { value: 'Blocked drain on our street' },
  });
  fireEvent.change(screen.getByLabelText(/Detailed Description/i), {
    target: { value: 'The drain is completely blocked with plastic and silt.' },
  });
  fireEvent.click(screen.getByText('Continue to Privacy Choice'));
  await screen.findByText('Step 5: Privacy Settings');
  fireEvent.click(screen.getByLabelText(/I understand how this report will be handled/i));
  fireEvent.click(screen.getByText('Review Report'));
  await screen.findByText('Step 6: Review & Submit');
}

describe('public API client wiring', () => {
  it('builds multipart report form with photo, honeypot and consent version', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          publicId: 'CA-2026-LIVE1',
          trackingSecret: 'secret-once',
          status: 'submitted',
          visibility: 'pending_review',
          isDemo: false,
          mediaErrors: [],
          message: 'Report received by CivicAlert and awaiting moderation review.',
        },
        201
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    // 1x1 transparent PNG data URL (browser-stripped photo stand-in).
    const png =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=';
    const form = buildReportFormData({
      categorySlug: 'flooding',
      title: 'Flooded street',
      description: 'Water everywhere on the road.',
      lat: 6.5,
      lng: 3.3,
      state: 'Lagos',
      hidePublicName: true,
      photoDataUrl: png,
      website: '',
    });
    const result = await api.createReport(form, 'idem-key-1');
    expect(result.trackingSecret).toBe('secret-once');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${API}/api/v1/reports/`);
    expect(new Headers(init.headers).get('Idempotency-Key')).toBe('idem-key-1');
    const body = init.body as FormData;
    expect(body.get('category')).toBe('flooding');
    expect(body.get('website')).toBe('');
    expect(body.get('consentVersion')).toBe('web-v1');
    expect(body.get('hidePublicName')).toBe('true');
    const photo = body.get('photos') as Blob;
    expect(photo).toBeInstanceOf(Blob);
    expect(photo.type).toBe('image/png');
    expect(photo.size).toBeGreaterThan(0);
  });

  it('adapter never invents private fields and keeps a hidden pin absent', () => {
    const report = projectionToReport({ ...publicProjection, publicLocation: null });
    expect(report.publicLocation.lat).toBeUndefined();
    expect(report.preciseLocation).toBeUndefined();
    expect(report.reporterContact).toBeUndefined();
    expect(report.postcodeRaw).toBeUndefined();
    expect(report.isDemo).toBe(false);
    expect(report.visibility).toBe('public');
  });
});

describe('report wizard live vs demo', () => {
  it('live submit shows the one-time secret and moderation truth', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            publicId: 'CA-2026-LIVE1',
            trackingSecret: 'TRK-ONCE-ONLY',
            status: 'submitted',
            visibility: 'pending_review',
            isDemo: false,
            mediaErrors: [],
            message:
              'Report received by CivicAlert and awaiting moderation review. It is not public yet and has not been sent to any agency.',
          },
          201
        )
      )
    );
    render(
      <MemoryRouter>
        <ReportIssuePage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Live reporting/i)).toBeInTheDocument();
    await driveWizardToReview();
    fireEvent.click(screen.getByText('Submit Report to CivicAlert'));
    expect(await screen.findByText('Report Received by CivicAlert')).toBeInTheDocument();
    expect(screen.getByText('TRK-ONCE-ONLY')).toBeInTheDocument();
    expect(screen.getByText(/Shown once/i)).toBeInTheDocument();
    expect(screen.getByText(/not been sent to any agency/i)).toBeInTheDocument();
    expect(screen.queryByText(/Demonstration Report Saved/i)).not.toBeInTheDocument();
  });

  it('live network failure is honest and demo copy is explicit, labelled', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('network down');
      })
    );
    render(
      <MemoryRouter>
        <ReportIssuePage />
      </MemoryRouter>
    );
    await driveWizardToReview();
    fireEvent.click(screen.getByText('Submit Report to CivicAlert'));
    expect(
      await screen.findByText(/has not been received by CivicAlert/i)
    ).toBeInTheDocument();
    expect(screen.queryByText('Report Received by CivicAlert')).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByText(/Save demonstration copy on this device instead/i)
    );
    expect(
      await screen.findByText('Demonstration Report Saved on This Device')
    ).toBeInTheDocument();
    expect(screen.getByText(/not been transmitted to CivicAlert or any agency/i)).toBeInTheDocument();
  });

  it('demo mode is labelled device-only before anything is entered', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(
      <MemoryRouter>
        <ReportIssuePage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Demonstration only/i)).toBeInTheDocument();
    expect(screen.getByText(/stored only on this device/i)).toBeInTheDocument();
  });

  it('postcode lookup fails closed and never claims verified', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          {
            code: 'nipost_unavailable',
            verificationStatus: 'unavailable',
            message: 'Postcode verification is planned but not configured.',
          },
          503
        )
      )
    );
    render(
      <MemoryRouter>
        <ReportIssuePage />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByText('Continue to Evidence'));
    await screen.findByText('Step 2: Add Photo Evidence');
    fireEvent.click(screen.getByText('Continue to Location'));
    await screen.findByText('Step 3: Set Location');
    fireEvent.change(screen.getByLabelText(/Digital Postcode/i), {
      target: { value: '100213' },
    });
    fireEvent.click(screen.getByText('Check postcode'));
    expect(await screen.findByText(/stored unverified/i)).toBeInTheDocument();
    expect(screen.queryByText(/Postcode verified/i)).not.toBeInTheDocument();
  });
});

describe('tracking', () => {
  it('wrong secret stays locked against the server', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse(
          { code: 'invalid_tracking_secret', message: 'Tracking reference or secret is incorrect.' },
          403
        )
      )
    );
    render(
      <MemoryRouter>
        <TrackReportPage />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/Public Report Reference ID/i), {
      target: { value: 'CA-2026-LIVE1' },
    });
    fireEvent.change(screen.getByLabelText(/Tracking Secret Token/i), {
      target: { value: 'wrong-secret' },
    });
    fireEvent.click(screen.getByText('Look Up Report'));
    expect(await screen.findByText(/private reporter view stays locked/i)).toBeInTheDocument();
    expect(screen.queryByText(/Tracking secret verified/i)).not.toBeInTheDocument();
  });

  it('correct secret unlocks reporter view and follow-up posts to API', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    const fetchMock = vi.fn(async (url: string) =>
      url.includes('/follow-up/')
        ? jsonResponse(
            { id: 7, status: 'open', message: 'Flag received; CivicAlert will review.' },
            201
          )
        : jsonResponse(reporterProjection)
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter>
        <TrackReportPage />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/Public Report Reference ID/i), {
      target: { value: 'CA-2026-LIVE1' },
    });
    fireEvent.change(screen.getByLabelText(/Tracking Secret Token/i), {
      target: { value: 'right-secret' },
    });
    fireEvent.click(screen.getByText('Look Up Report'));
    expect(
      await screen.findByText(/Tracking secret verified by CivicAlert/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /flag for follow-up/i }));
    expect(await screen.findByText(/Flag received; CivicAlert will review/i)).toBeInTheDocument();
    const followUpCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/follow-up/')
    ) as unknown as [string, RequestInit];
    expect(JSON.parse(String(followUpCall[1].body))).toMatchObject({
      trackingSecret: 'right-secret',
    });
  });
});

describe('public board and details', () => {
  it('live board shows approved API reports without demo labelling', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ results: [publicProjection], page: 1, pageSize: 50, total: 1 })
      )
    );
    render(
      <MemoryRouter>
        <PublicReportsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText('Street flooded after rain')).toBeInTheDocument();
    expect(screen.getByText(/1 of 1 moderator-approved published reports/i)).toBeInTheDocument();
    expect(screen.queryByText(/Demonstration board/i)).not.toBeInTheDocument();
  });

  it('unreachable API falls back to clearly labelled demo data', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('network down');
      })
    );
    render(
      <MemoryRouter>
        <PublicReportsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText(/Live reports unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/seeded demonstration data/i)).toBeInTheDocument();
    expect(screen.getByText(/CA-2026-8194/)).toBeInTheDocument();
  });

  it('details flag succeeds only on API response', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    const fetchMock = vi.fn(async (url: string) =>
      url.includes('/flag/')
        ? jsonResponse({ id: 3, status: 'open', message: 'Thanks. A moderator will review this report.' }, 201)
        : jsonResponse(publicProjection)
    );
    vi.stubGlobal('fetch', fetchMock);
    render(
      <MemoryRouter initialEntries={['/reports/CA-2026-LIVE1']}>
        <Routes>
          <Route path="/reports/:publicId" element={<ReportDetailsPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('Street flooded after rain')).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Flag this report for moderation review/i));
    fireEvent.click(screen.getByText('Send flag to moderators'));
    expect(
      await screen.findByText(/Thanks. A moderator will review this report/i)
    ).toBeInTheDocument();
  });
});

describe('pilot and contact intake', () => {
  it('pilot live success shows server message and sends honeypot', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          id: 1,
          status: 'new',
          message:
            'Pilot request received. This does not create an account, grant agency access, or make your organisation a partner.',
        },
        201
      )
    );
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(
      <MemoryRouter>
        <PilotRequestPage />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/Official Organisation/i), {
      target: { value: 'Example Waste Authority' },
    });
    fireEvent.change(screen.getByLabelText(/Jurisdiction Scope/i), {
      target: { value: 'Ikeja' },
    });
    fireEvent.change(screen.getByLabelText(/Contact Officer Name/i), {
      target: { value: 'Ada Officer' },
    });
    fireEvent.change(screen.getByLabelText(/Official Institutional Email/i), {
      target: { value: 'ada@example.gov.ng' },
    });
    fireEvent.click(container.querySelector('input[type="checkbox"]') as Element);
    expect(container.querySelector('input[name="website"]')).not.toBeNull();
    fireEvent.click(screen.getByText('Submit Pilot Request'));
    expect(await screen.findByText(/Pilot request received/i)).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toMatchObject({
      organizationName: 'Example Waste Authority',
      website: '',
    });
  });

  it('contact demo mode stores nothing and keeps the entered text', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/Your Full Name/i), { target: { value: 'Amina' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'amina@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Subject/i), { target: { value: 'Hello' } });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: { value: 'Please keep this text.' },
    });
    fireEvent.click(screen.getByText('Send Message'));
    expect(await screen.findByText(/Nothing was transmitted/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Message/i) as HTMLTextAreaElement).value).toBe(
      'Please keep this text.'
    );
  });

  it('contact live failure is honest, success only from API', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({ code: 'rate_limited', message: 'Too many requests.' }, 429)
      )
    );
    render(
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/Your Full Name/i), { target: { value: 'Amina' } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'amina@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/Subject/i), { target: { value: 'Hello' } });
    fireEvent.change(screen.getByLabelText(/Message/i), { target: { value: 'Hi there.' } });
    fireEvent.click(screen.getByText('Send Message'));
    expect(await screen.findByText(/Your message was not stored/i)).toBeInTheDocument();
    expect(screen.queryByText(/Message received by CivicAlert/i)).not.toBeInTheDocument();
  });
});

describe('home statistics', () => {
  it('live stats show method label and demo segregation', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          totalApproved: 4,
          byCategory: { flooding: 4 },
          byState: { Lagos: 4 },
          byStatus: { under_review: 4 },
          method:
            'Counts of approved, published, non-demo reports only, computed from the CivicAlert database at request time.',
          generatedAt: '2026-12-25T12:00:00Z',
        })
      )
    );
    render(<PublicStatsSection />);
    expect(await screen.findByText(/Approved published reports/i)).toBeInTheDocument();
    expect(screen.getByText(/non-demo reports only/i)).toBeInTheDocument();
    expect(screen.getByText(/Demonstration reports are excluded/i)).toBeInTheDocument();
  });

  it('demo stats invent no numbers', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(<PublicStatsSection />);
    expect(screen.getByText(/no live statistics/i)).toBeInTheDocument();
    expect(screen.getByText(/never counted as real reports/i)).toBeInTheDocument();
  });
});

describe('reporter account', () => {
  it('register shows enumeration-safe message; OTP 503 is honest', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.includes('/otp/request/')
          ? jsonResponse(
              { code: 'email_unconfigured', message: 'Email verification is not configured yet.' },
              503
            )
          : jsonResponse(
              { message: 'If this email can be registered, your account is ready to sign in.' },
              201
            )
      )
    );
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText(/^Email$/i), {
      target: { value: 'reporter@example.ng' },
    });
    fireEvent.change(screen.getByLabelText(/^Password$/i), {
      target: { value: 'a-strong-password-123' },
    });
    fireEvent.click(screen.getByText('Create account'));
    expect(
      await screen.findByText(/If this email can be registered/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText('Send one-time code'));
    expect(
      await screen.findByText(/Email verification is not configured yet/i)
    ).toBeInTheDocument();
  });

  it('my reports lists the signed-in reporter reports with visibility', async () => {
    vi.stubEnv('VITE_API_BASE_URL', API);
    setToken('test-token');
    const user = {
      id: 9,
      email: 'reporter@example.ng',
      displayName: 'Reporter',
      emailVerified: true,
      roles: [{ role: 'reporter', scopeState: '', scopeLga: '', categories: [] }],
      totpEnrolled: false,
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.includes('/auth/me/')
          ? jsonResponse(user)
          : jsonResponse({ results: [reporterProjection], total: 1 })
      )
    );
    render(
      <MemoryRouter>
        <AuthProvider>
          <MyReportsPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText('CA-2026-LIVE1')).toBeInTheDocument();
    expect(screen.getByText(/awaiting moderation, not public/i)).toBeInTheDocument();
  });
});
