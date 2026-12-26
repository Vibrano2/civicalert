import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ModeNotice } from '../../components/common/ModeNotice';
import { Turnstile } from '../../components/common/Turnstile';
import {
  ReporterReportProjection,
  api,
  apiErrorText,
  hasRole,
} from '../../services/apiClient';
import { projectionToReport } from '../../services/publicData';
import { useAuth } from '../../services/auth';
import { ReportStatus } from '../../types';

/**
 * Reporter account pages (slice 10): registration, email-OTP sign-in and
 * "my reports". Registration is enumeration-safe on the server, so the
 * UI shows its generic message and never claims an account was created
 * for an email that may already exist. OTP stays fail-closed (503)
 * until SMTP is configured; that error is shown honestly.
 */

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]';
const cardCls = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4';

function Shell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-[#0F2747]">{title}</h1>
      <p className="mt-2 text-sm text-[#475569]">{intro}</p>
      <div className="mt-6 space-y-6">{children}</div>
    </div>
  );
}

function Note({ kind, text }: { kind: 'error' | 'success'; text: string }) {
  if (!text) return null;
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={
        kind === 'error'
          ? 'rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800'
          : 'rounded-lg border border-[#0B7A3E]/30 bg-[#E8F5EC] px-4 py-3 text-sm text-[#14532d]'
      }
    >
      {text}
    </div>
  );
}

export const RegisterPage: React.FC = () => {
  const { user, apiConfigured, adoptSession } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return (
      <Shell title="Your account" intro={`Signed in as ${user.email}.`}>
        <div className={cardCls}>
          <p className="text-sm text-[#475569]">
            <Link className="font-semibold text-[#0B7A3E]" to="/my-reports">
              View my reports
            </Link>{' '}
            or{' '}
            <Link className="font-semibold text-[#0B7A3E]" to="/notifications">
              notifications
            </Link>
            .
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      title="Create a reporter account"
      intro="An account lets you see your own reports and in-app notifications. Reporting as a guest with a tracking secret also works; an account never grants moderator or agency access."
    >
      {!apiConfigured && (
        <ModeNotice variant="demo">
          <strong>Demonstration only:</strong> the CivicAlert API is not configured for this
          site, so accounts cannot be created here and nothing you enter is transmitted.
        </ModeNotice>
      )}

      <form
        className={cardCls}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          setMessage('');
          try {
            const result = await api.register(email.trim(), password, displayName.trim());
            setMessage(
              `${result.message} Sign in with your email and password, or verify your email with a one-time code below.`
            );
            setOtpEmail(email.trim());
          } catch (err) {
            setError(apiErrorText(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2 className="text-lg font-bold text-[#0F2747]">Register</h2>
        <Note kind="error" text={error} />
        <Note kind="success" text={message} />
        <label className="block text-sm font-medium text-[#0F2747]">
          Display name (optional)
          <input className={inputCls} value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="name" />
        </label>
        <label className="block text-sm font-medium text-[#0F2747]">
          Email
          <input type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="block text-sm font-medium text-[#0F2747]">
          Password
          <input type="password" required className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </label>
        <Turnstile action="register" />
        <Button type="submit" isLoading={busy} disabled={!apiConfigured} className="w-full justify-center">
          Create account
        </Button>
        <p className="text-xs text-slate-500">
          Already registered?{' '}
          <Link className="font-semibold text-[#0B7A3E]" to="/login">
            Sign in
          </Link>
          .
        </p>
      </form>

      <div className={cardCls}>
        <h2 className="text-lg font-bold text-[#0F2747]">Email one-time code</h2>
        <p className="text-xs text-slate-500">
          Request a 6-digit code to verify your email and sign in. Codes expire in 10
          minutes. If email delivery is not configured yet, CivicAlert will say so instead
          of pretending a code was sent. Staff still need password plus authenticator code
          for staff tools.
        </p>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            setMessage('');
            try {
              const result = await api.otpRequest(otpEmail.trim(), 'login');
              setMessage(result.message);
            } catch (err) {
              setError(apiErrorText(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-sm font-medium text-[#0F2747]">
            Email for code
            <input type="email" required className={inputCls} value={otpEmail} onChange={(e) => setOtpEmail(e.target.value)} autoComplete="email" />
          </label>
          <Button type="submit" variant="outline" isLoading={busy} disabled={!apiConfigured}>
            Send one-time code
          </Button>
        </form>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              const result = await api.otpVerify(otpEmail.trim(), otpCode.trim(), 'login');
              adoptSession(result.token, result.user);
              navigate('/my-reports');
            } catch (err) {
              setError(apiErrorText(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-sm font-medium text-[#0F2747]">
            One-time code
            <input
              required
              className={inputCls}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6-digit code"
            />
          </label>
          <Button type="submit" isLoading={busy} disabled={!apiConfigured}>
            Verify code and sign in
          </Button>
        </form>
      </div>
    </Shell>
  );
};

export const MyReportsPage: React.FC = () => {
  const { user, loading, apiConfigured } = useAuth();
  const [reports, setReports] = useState<ReporterReportProjection[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!apiConfigured || !user) return;
    let cancelled = false;
    api
      .myReports()
      .then((page) => {
        if (!cancelled) setReports(page.results);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorText(err));
      });
    return () => {
      cancelled = true;
    };
  }, [apiConfigured, user]);

  if (!apiConfigured) {
    return (
      <Shell title="My reports" intro="Your submitted reports and their moderation status.">
        <ModeNotice variant="demo">
          <strong>Demonstration only:</strong> the CivicAlert API is not configured for this
          site, so there is no account or server-side report list. Demonstration reports
          live only on the device where they were entered and are viewed via Track with
          their tracking secret.
        </ModeNotice>
      </Shell>
    );
  }
  if (loading) {
    return (
      <Shell title="My reports" intro="Your submitted reports and their moderation status.">
        <p role="status" className="text-sm text-[#475569]">Checking your session…</p>
      </Shell>
    );
  }
  if (!user) {
    return (
      <Shell title="My reports" intro="Sign in to see reports submitted from your account.">
        <div className={cardCls}>
          <p className="text-sm text-[#475569]">
            <Link className="font-semibold text-[#0B7A3E]" to="/login">Sign in</Link> or{' '}
            <Link className="font-semibold text-[#0B7A3E]" to="/register">create an account</Link>.
            Guest reports are viewed on the{' '}
            <Link className="font-semibold text-[#0B7A3E]" to="/track">Track page</Link> with
            their tracking secret.
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      title="My reports"
      intro={`Reports submitted while signed in as ${user.email}. Unpublished reports are visible only to you, scoped staff, or whoever holds the tracking secret.`}
    >
      <Note kind="error" text={error} />
      {reports === null && !error && (
        <p role="status" className="text-sm text-[#475569]">Loading your reports…</p>
      )}
      {reports !== null && reports.length === 0 && (
        <div className={cardCls}>
          <p className="text-sm text-[#475569]">
            No reports submitted from this account yet.{' '}
            <Link className="font-semibold text-[#0B7A3E]" to="/report">
              Report an issue
            </Link>
            .
          </p>
        </div>
      )}
      {reports?.map((projection) => {
        const report = projectionToReport(projection);
        return (
          <div key={projection.publicId} className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-[#0F2747]">{projection.publicId}</span>
              <StatusBadge status={report.status as ReportStatus} size="sm" />
            </div>
            <p className="font-semibold text-[#0F2747]">{report.title}</p>
            <p className="text-sm text-[#475569]">{report.description}</p>
            <p className="text-xs text-slate-500">
              {report.categoryTitle} · {report.publicLocation.generalArea},{' '}
              {report.publicLocation.state} · visibility: {projection.visibility.replace(/_/g, ' ')}
              {projection.visibility === 'pending_review' &&
                ' (awaiting moderation, not public)'}
            </p>
            <p className="text-xs">
              {projection.visibility === 'approved' ? (
                <Link className="font-semibold text-[#0B7A3E]" to={`/reports/${projection.publicId}`}>
                  View public report
                </Link>
              ) : (
                <Link className="font-semibold text-[#0B7A3E]" to={`/track?ref=${projection.publicId}`}>
                  Track with secret
                </Link>
              )}
              {hasRole(user, 'moderator', 'agency_officer', 'admin') && (
                <>
                  {' · '}
                  <Link className="font-semibold text-[#0B7A3E]" to="/notifications">
                    Notifications
                  </Link>
                </>
              )}
            </p>
          </div>
        );
      })}
    </Shell>
  );
};
