import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { api, hasRole, isApiConfigured, setToken, ApiUser } from '../services/apiClient';
import { AuthProvider } from '../services/auth';
import { LoginPage, ModerationPage, NotificationsPage } from '../pages/Staff';
import { Header } from '../components/layout/Header';

const moderator: ApiUser = {
  id: 1,
  email: 'mod@example.ng',
  displayName: 'Mod',
  emailVerified: true,
  roles: [{ role: 'moderator', scopeState: 'Lagos', scopeLga: '', categories: [] }],
  totpEnrolled: true,
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  setToken(null);
  window.localStorage.clear();
});

describe('API client honesty', () => {
  it('fails closed with api_unconfigured when VITE_API_BASE_URL is unset', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    expect(isApiConfigured()).toBe(false);
    await expect(api.me()).rejects.toMatchObject({ code: 'api_unconfigured' });
  });

  it('sends the bearer token and surfaces server error messages', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    setToken('test-token');
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ code: 'reason_required', message: 'A reason is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.moderationApprove('CA-1', '')).rejects.toMatchObject({
      code: 'reason_required',
      message: 'A reason is required.',
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer test-token');
  });

  it('hasRole gates staff areas', () => {
    expect(hasRole(moderator, 'moderator', 'admin')).toBe(true);
    expect(hasRole(moderator, 'agency_officer')).toBe(false);
    expect(hasRole(null, 'admin')).toBe(false);
  });
});

describe('Staff pages', () => {
  it('login page is honest when the API is unconfigured', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(
      <MemoryRouter>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/API is not configured/i)).toBeInTheDocument();
  });

  it('moderation page shows the unconfigured state instead of fake queue data', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(
      <MemoryRouter>
        <AuthProvider>
          <ModerationPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/staff tools are unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/labelled demo data only/i)).toBeInTheDocument();
  });

  it('moderator sees queue, private contact and explicit photo moderation', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test');
    setToken('test-token');
    const report = {
      publicId: 'CA-2026-TEST1',
      category: { slug: 'flooding', label: 'Flooding' },
      title: '',
      description: 'Street flooded.',
      status: 'submitted',
      visibility: 'pending_review',
      state: 'Lagos',
      lga: 'Ikeja',
      isDemo: false,
      reporterContact: 'citizen@example.ng',
      postcodeRaw: '100001',
      postcodeStatus: 'not_checked',
      locationPrecision: 'grid',
      media: [{ id: '12345678-aaaa', contentType: 'image/jpeg', moderationStatus: 'pending' }],
      events: [],
      createdAt: '2026-12-25T10:00:00Z',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const body = url.includes('/auth/me/')
          ? moderator
          : url.includes('/moderation/queue/')
            ? { results: [report], total: 1 }
            : url.includes('/moderation/reports/')
              ? report
              : { results: [] };
        return new Response(JSON.stringify(body), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    render(
      <MemoryRouter>
        <AuthProvider>
          <ModerationPage />
        </AuthProvider>
      </MemoryRouter>
    );
    const card = await screen.findByText(/CA-2026-TEST1/);
    fireEvent.click(card);
    expect(await screen.findByText(/citizen@example\.ng/)).toBeInTheDocument();
    expect(screen.getByText(/explicit moderation/i)).toBeInTheDocument();
    expect(screen.getByText(/Approve photo/)).toBeInTheDocument();
    expect(screen.getByText(/never auto-approves pending photos/i)).toBeInTheDocument();
  });

  it('notifications page states the fail-closed channel policy', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(
      <MemoryRouter>
        <AuthProvider>
          <NotificationsPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/never claimed as sent/i)).toBeInTheDocument();
  });

  it('header shows Sign in and no staff links when signed out', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(
      <MemoryRouter>
        <AuthProvider>
          <Header />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getAllByText('Sign in').length).toBeGreaterThan(0);
    expect(screen.queryByText('Moderation')).not.toBeInTheDocument();
    expect(screen.queryByText('Agency')).not.toBeInTheDocument();
  });
});
