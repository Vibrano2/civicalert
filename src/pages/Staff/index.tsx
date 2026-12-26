import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import {
  Analytics,
  ApiError,
  AuditRow,
  FlagItem,
  FollowUpItem,
  InboxItem,
  NotificationItem,
  StaffReport,
  api,
  hasRole,
} from '../../services/apiClient';
import { useAuth } from '../../services/auth';
import { Turnstile } from '../../components/common/Turnstile';

/**
 * Staff web UI (slices 3-9): login, moderation queue, agency dashboard,
 * admin inbox/analytics/audit, notifications. All data comes from the API;
 * when VITE_API_BASE_URL is unset these pages say so honestly instead of
 * showing demo data as if it were live operations.
 */

const inputCls =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]';
const cardCls = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';

function Shell({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-[#0F2747]">{title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-[#475569]">{intro}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function ErrorNote({ error }: { error: string }) {
  if (!error) return null;
  return (
    <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      {error}
    </div>
  );
}

function errorText(err: unknown): string {
  return err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';
}

/** Role gate: signed-out users go to login; wrong roles get an honest note. */
function Gate({
  roles,
  children,
}: {
  roles: ('moderator' | 'agency_officer' | 'admin' | 'reporter')[];
  children: React.ReactNode;
}) {
  const { user, loading, apiConfigured } = useAuth();
  if (!apiConfigured) {
    return (
      <div className={cardCls} role="status">
        <p className="text-sm text-[#475569]">
          The CivicAlert API is not configured for this site yet, so staff tools are unavailable.
          Public pages continue to show clearly labelled demo data only.
        </p>
      </div>
    );
  }
  if (loading) return <p role="status" className="text-sm text-[#475569]">Checking your session…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!hasRole(user, ...roles)) {
    return (
      <div className={cardCls} role="status">
        <p className="text-sm text-[#475569]">
          Your account ({user.email}) does not have the role needed for this page. Roles are granted
          by a CivicAlert admin inside a defined scope; submitting a pilot request never grants access.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export const LoginPage: React.FC = () => {
  const { user, login, logout, apiConfigured } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [totpSecret, setTotpSecret] = useState('');

  if (user) {
    return (
      <Shell title="Your account" intro={`Signed in as ${user.email}.`}>
        <div className={cardCls}>
          <p className="text-sm text-[#475569]">
            Roles: {user.roles.map((r) => r.role).join(', ') || 'none'}.{' '}
            <Link className="font-semibold text-[#0B7A3E]" to="/my-reports">My reports</Link>.
            {hasRole(user, 'moderator', 'admin') && (
              <> <Link className="font-semibold text-[#0B7A3E]" to="/moderation">Open moderation queue</Link>.</>
            )}
            {hasRole(user, 'agency_officer') && (
              <> <Link className="font-semibold text-[#0B7A3E]" to="/agency">Open agency dashboard</Link>.</>
            )}
            {hasRole(user, 'admin') && (
              <> <Link className="font-semibold text-[#0B7A3E]" to="/admin">Open admin</Link>.</>
            )}
          </p>
          {!user.totpEnrolled && hasRole(user, 'moderator', 'agency_officer', 'admin') && (
            <div className="mt-4">
              <p className="text-sm text-[#475569]">
                Staff access requires two-factor authentication. Enroll an authenticator app:
              </p>
              {totpSecret ? (
                <p className="mt-2 break-all rounded bg-slate-50 p-3 font-mono text-xs">{totpSecret}</p>
              ) : (
                <Button
                  className="mt-2"
                  variant="outline"
                  onClick={async () => {
                    try {
                      setTotpSecret((await api.totpEnroll()).otpauthUrl);
                    } catch (err) {
                      setError(errorText(err));
                    }
                  }}
                >
                  Start 2FA enrollment
                </Button>
              )}
              <form
                className="mt-3 flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await api.totpVerify(totpCode);
                    window.location.reload();
                  } catch (err) {
                    setError(errorText(err));
                  }
                }}
              >
                <input aria-label="Authenticator code" className={inputCls} value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)} placeholder="6-digit code" />
                <Button type="submit">Confirm 2FA</Button>
              </form>
            </div>
          )}
          <ErrorNote error={error} />
          <Button className="mt-4" variant="outline" onClick={() => void logout()}>
            Sign out
          </Button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title="Sign in" intro="For CivicAlert moderators, agency officers, admins and registered reporters.">
      {!apiConfigured && (
        <ErrorNote error="The CivicAlert API is not configured for this site yet (VITE_API_BASE_URL is unset), so sign-in is unavailable." />
      )}
      <form
        className={`${cardCls} max-w-md space-y-3`}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            const signedIn = await login(email, password, totpCode || undefined);
            navigate(
              hasRole(signedIn, 'moderator', 'admin')
                ? '/moderation'
                : hasRole(signedIn, 'agency_officer')
                  ? '/agency'
                  : '/notifications'
            );
          } catch (err) {
            setError(errorText(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <ErrorNote error={error} />
        <label className="block text-sm font-medium text-[#0F2747]">
          Email
          <input type="email" required className={inputCls} value={email}
            onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <label className="block text-sm font-medium text-[#0F2747]">
          Password
          <input type="password" required className={inputCls} value={password}
            onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        <label className="block text-sm font-medium text-[#0F2747]">
          Authenticator code (staff with 2FA)
          <input className={inputCls} value={totpCode} onChange={(e) => setTotpCode(e.target.value)}
            inputMode="numeric" autoComplete="one-time-code" />
        </label>
        <Turnstile action="login" />
        <Button type="submit" isLoading={busy} className="w-full justify-center">
          Sign in
        </Button>
        <p className="text-xs text-slate-500">
          New reporter?{' '}
          <Link className="font-semibold text-[#0B7A3E]" to="/register">
            Create an account or use an email one-time code
          </Link>
          .
        </p>
      </form>
    </Shell>
  );
};

function ReportSummary({ report }: { report: StaffReport }) {
  return (
    <div>
      <p className="font-semibold text-[#0F2747]">
        {report.publicId} · {report.category.label}
      </p>
      <p className="text-sm text-[#475569]">
        {report.state}{report.lga ? `, ${report.lga}` : ''} · status {report.status} ·{' '}
        {report.visibility}
        {report.assignedOrganization ? ` · routed to ${report.assignedOrganization.name}` : ''}
        {report.openFlags ? ` · ${report.openFlags} open flag(s)` : ''}
        {report.openFollowUps ? ` · ${report.openFollowUps} open follow-up(s)` : ''}
      </p>
      <p className="mt-1 text-sm text-[#334155]">{report.description}</p>
    </div>
  );
}

export const ModerationPage: React.FC = () => {
  const [queue, setQueue] = useState<StaffReport[]>([]);
  const [selected, setSelected] = useState<StaffReport | null>(null);
  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [orgs, setOrgs] = useState<{ id: number; name: string }[]>([]);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [q, f, fu, o] = await Promise.all([
        api.moderationQueue(''),
        api.moderationFlags(),
        api.staffFollowUps(),
        api.organizations(),
      ]);
      setQueue(q.results);
      setFlags(f.results);
      setFollowUps(fu.results);
      setOrgs(o.results);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (fn: () => Promise<unknown>, done: string) => {
    if (!reason.trim()) {
      setError('A reason is required; it is audit-logged.');
      return;
    }
    setError('');
    try {
      await fn();
      setNotice(done);
      if (selected) setSelected(await api.moderationDetail(selected.publicId));
      await load();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <Shell
      title="Moderation queue"
      intro="Scoped to your moderator/admin assignments. Publishing never auto-approves pending photos: approve or reject each one first. Every action needs a reason and is audit-logged."
    >
      <Gate roles={['moderator', 'admin']}>
        <ErrorNote error={error} />
        {notice && <p role="status" className="mb-4 rounded-lg bg-[#E8F5EC] px-4 py-3 text-sm text-[#0B7A3E]">{notice}</p>}
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-label="Reports in scope" className="space-y-3">
            {queue.length === 0 && <p className="text-sm text-[#475569]">No reports in your scope.</p>}
            {queue.map((report) => (
              <button
                key={report.publicId}
                className={`${cardCls} w-full text-left hover:border-[#0B7A3E]`}
                onClick={async () => {
                  try {
                    setSelected(await api.moderationDetail(report.publicId));
                  } catch (err) {
                    setError(errorText(err));
                  }
                }}
              >
                <ReportSummary report={report} />
              </button>
            ))}
          </section>
          <section aria-label="Review detail" className="space-y-4">
            {selected ? (
              <div className={cardCls}>
                <ReportSummary report={selected} />
                <dl className="mt-3 space-y-1 text-sm text-[#475569]">
                  <div>Reporter contact (private): {selected.reporterContact || 'not provided'}</div>
                  <div>Postcode: {selected.postcodeRaw || 'none'} ({selected.postcodeStatus}, unverified unless NIPOST confirms)</div>
                  <div>Location precision: {selected.locationPrecision ?? 'grid'}</div>
                </dl>
                <label className="mt-4 block text-sm font-medium text-[#0F2747]">
                  Reason (required, audit-logged)
                  <input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button onClick={() => void act(() => api.moderationApprove(selected.publicId, reason), 'Report published.')}>
                    Approve &amp; publish
                  </Button>
                  <Button variant="outline" onClick={() => void act(() => api.moderationReject(selected.publicId, reason), 'Report rejected.')}>
                    Reject
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      void act(
                        () =>
                          api.moderationRedact(selected.publicId, {
                            title: selected.title,
                            description: selected.description,
                            locationPrecision: 'coarse',
                            hidePublicName: true,
                            reason,
                          }),
                        'Redaction saved (coarse location, name hidden).'
                      )
                    }
                  >
                    Redact: coarse location + hide name
                  </Button>
                </div>
                <h2 className="mt-5 font-semibold text-[#0F2747]">Photos (explicit moderation)</h2>
                {selected.media.length === 0 && <p className="text-sm text-[#475569]">No photos.</p>}
                {selected.media.map((media) => (
                  <div key={media.id} className="mt-2 flex items-center justify-between gap-2 text-sm">
                    <span>{media.id.slice(0, 8)}… · {media.moderationStatus}</span>
                    <span className="flex gap-2">
                      <Button size="sm" variant="mint"
                        onClick={() => void act(() => api.moderationMedia(selected.publicId, media.id, 'approved', reason), 'Photo approved.')}>
                        Approve photo
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => void act(() => api.moderationMedia(selected.publicId, media.id, 'rejected', reason), 'Photo rejected.')}>
                        Reject photo
                      </Button>
                    </span>
                  </div>
                ))}
                <h2 className="mt-5 font-semibold text-[#0F2747]">Route to agency / merge duplicate</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {orgs.map((org) => (
                    <Button key={org.id} size="sm" variant="secondary"
                      onClick={() => void act(() => api.moderationAssign(selected.publicId, { organizationId: org.id, reason }), `Routed internally to ${org.name}. This is not verified agency delivery.`)}>
                      Route to {org.name}
                    </Button>
                  ))}
                  {orgs.length === 0 && <p className="text-sm text-[#475569]">No organisations yet; an admin creates them.</p>}
                </div>
                <DuplicateMerge report={selected} reason={reason} onDone={setNotice} onError={setError} />
              </div>
            ) : (
              <p className="text-sm text-[#475569]">Select a report to review its private fields and act.</p>
            )}
            <div className={cardCls}>
              <h2 className="font-semibold text-[#0F2747]">Open public flags</h2>
              {flags.length === 0 && <p className="text-sm text-[#475569]">None.</p>}
              {flags.map((flag) => (
                <div key={flag.id} className="mt-2 flex items-center justify-between gap-2 text-sm">
                  <span>{flag.reportPublicId} · {flag.reason} · {flag.details}</span>
                  <span className="flex gap-2">
                    <Button size="sm" variant="outline"
                      onClick={() => void act(() => api.flagReview(flag.id, 'dismissed', reason), 'Flag dismissed.')}>
                      Dismiss
                    </Button>
                    <Button size="sm" variant="outline"
                      onClick={() => void act(() => api.flagReview(flag.id, 'actioned', reason, true), 'Flag actioned; report hidden.')}>
                      Action + hide
                    </Button>
                  </span>
                </div>
              ))}
              <h2 className="mt-5 font-semibold text-[#0F2747]">Open follow-ups</h2>
              {followUps.length === 0 && <p className="text-sm text-[#475569]">None.</p>}
              {followUps.map((item) => (
                <div key={item.id} className="mt-2 flex items-center justify-between gap-2 text-sm">
                  <span>{item.reportPublicId} · {item.reason || 'follow-up requested'}</span>
                  <Button size="sm" variant="mint"
                    onClick={async () => {
                      try {
                        await api.followUpHandle(item.id);
                        await load();
                      } catch (err) {
                        setError(errorText(err));
                      }
                    }}>
                    Mark handled
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </Gate>
    </Shell>
  );
};

function DuplicateMerge({
  report,
  reason,
  onDone,
  onError,
}: {
  report: StaffReport;
  reason: string;
  onDone: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [hints, setHints] = useState<StaffReport[]>([]);
  const [method, setMethod] = useState('');
  return (
    <div className="mt-3">
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          try {
            const result = await api.duplicateHints(report.publicId);
            setHints(result.results);
            setMethod(result.method);
          } catch (err) {
            onError(errorText(err));
          }
        }}
      >
        Find duplicate hints
      </Button>
      {method && <p className="mt-2 text-xs text-[#475569]">{method}</p>}
      {hints.map((hint) => (
        <div key={hint.publicId} className="mt-2 flex items-center justify-between gap-2 text-sm">
          <span>{hint.publicId} · {hint.description}</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              if (!reason.trim()) {
                onError('A reason is required; it is audit-logged.');
                return;
              }
              try {
                await api.moderationMerge(report.publicId, hint.publicId, reason);
                onDone(`Merged into ${hint.publicId}.`);
              } catch (err) {
                onError(errorText(err));
              }
            }}
          >
            Merge into this
          </Button>
        </div>
      ))}
    </div>
  );
}

export const AgencyPage: React.FC = () => {
  const [queue, setQueue] = useState<StaffReport[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [selected, setSelected] = useState<StaffReport | null>(null);
  const [toStatus, setToStatus] = useState('under_review');
  const [reason, setReason] = useState('');
  const [publicNote, setPublicNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      const [q, fu] = await Promise.all([api.agencyQueue(), api.agencyFollowUps()]);
      setQueue(q.results);
      setFollowUps(fu.results);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Shell
      title="Agency dashboard"
      intro="Only reports assigned to you or your organisation, inside your scope. You can record review, progress, resolution (with evidence) or closed-unverified. Publishing and moderation stay with CivicAlert moderators, and you cannot resolve a report you submitted."
    >
      <Gate roles={['agency_officer']}>
        <ErrorNote error={error} />
        {notice && <p role="status" className="mb-4 rounded-lg bg-[#E8F5EC] px-4 py-3 text-sm text-[#0B7A3E]">{notice}</p>}
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-label="Assigned reports" className="space-y-3">
            {queue.length === 0 && <p className="text-sm text-[#475569]">No reports are assigned to you yet.</p>}
            {queue.map((report) => (
              <button key={report.publicId} className={`${cardCls} w-full text-left hover:border-[#0B7A3E]`}
                onClick={async () => {
                  try {
                    setSelected(await api.agencyDetail(report.publicId));
                  } catch (err) {
                    setError(errorText(err));
                  }
                }}>
                <ReportSummary report={report} />
              </button>
            ))}
            <div className={cardCls}>
              <h2 className="font-semibold text-[#0F2747]">Follow-up queue</h2>
              {followUps.length === 0 && <p className="text-sm text-[#475569]">No follow-ups on assigned reports.</p>}
              {followUps.map((item) => (
                <p key={item.id} className="mt-1 text-sm text-[#475569]">
                  {item.reportPublicId} · {item.status} · {item.reason || 'follow-up requested'}
                </p>
              ))}
            </div>
          </section>
          <section aria-label="Update report">
            {selected ? (
              <form
                className={`${cardCls} space-y-3`}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = new FormData();
                  form.set('toStatus', toStatus);
                  form.set('reason', reason);
                  form.set('publicNote', publicNote);
                  if (photo) form.set('photo', photo);
                  try {
                    setSelected(await api.agencyTransition(selected.publicId, form));
                    setNotice(`Report moved to ${toStatus}; the update is attributed to you.`);
                    await load();
                  } catch (err) {
                    setError(errorText(err));
                  }
                }}
              >
                <ReportSummary report={selected} />
                <label className="block text-sm font-medium text-[#0F2747]">
                  New status
                  <select className={inputCls} value={toStatus} onChange={(e) => setToStatus(e.target.value)}>
                    <option value="under_review">Under review</option>
                    <option value="in_progress">In progress (documented activity)</option>
                    <option value="resolved">Resolved (outcome note or evidence)</option>
                    <option value="closed_unverified">Closed, unverified</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-[#0F2747]">
                  Reason (required, audit-logged)
                  <input required className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
                </label>
                <label className="block text-sm font-medium text-[#0F2747]">
                  Public note
                  <textarea className={inputCls} value={publicNote} onChange={(e) => setPublicNote(e.target.value)} />
                </label>
                <label className="block text-sm font-medium text-[#0F2747]">
                  Evidence photo (optional; moderated before it can be public)
                  <input type="file" accept="image/jpeg,image/png,image/webp" className={inputCls}
                    onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                </label>
                <Button type="submit">Record update</Button>
              </form>
            ) : (
              <p className="text-sm text-[#475569]">Select an assigned report to update it.</p>
            )}
          </section>
        </div>
      </Gate>
    </Shell>
  );
};

function CountTable({ title, counts }: { title: string; counts: Record<string, number> }) {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, n]) => n));
  return (
    <div className={cardCls}>
      <h2 className="font-semibold text-[#0F2747]">{title}</h2>
      {entries.length === 0 && <p className="text-sm text-[#475569]">No data yet.</p>}
      {entries.map(([label, n]) => (
        <div key={label} className="mt-2 text-sm">
          <div className="flex justify-between"><span>{label}</span><span className="font-semibold">{n}</span></div>
          <div className="mt-1 h-2 rounded bg-slate-100" aria-hidden="true">
            <div className="h-2 rounded bg-[#0B7A3E]" style={{ width: `${(n / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export const AdminPage: React.FC = () => {
  const [tab, setTab] = useState<'inbox' | 'analytics' | 'audit'>('inbox');
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [auditRows, setAuditRows] = useState<AuditRow[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [i, a, au] = await Promise.all([api.adminInbox(), api.adminAnalytics(), api.adminAudit()]);
      setInbox(i.results);
      setAnalytics(a);
      setAuditRows(au.results);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Shell
      title="Admin"
      intro="Pilot/contact inbox, real analytics (demo excluded) and the append-only audit log. Responding in the inbox never provisions agency access; role grants stay a separate verified decision."
    >
      <Gate roles={['admin']}>
        <ErrorNote error={error} />
        <div className="mb-4 flex gap-2" role="tablist" aria-label="Admin sections">
          {(['inbox', 'analytics', 'audit'] as const).map((name) => (
            <Button key={name} variant={tab === name ? 'primary' : 'outline'} onClick={() => setTab(name)}>
              {name === 'inbox' ? 'Inbox' : name === 'analytics' ? 'Analytics' : 'Audit log'}
            </Button>
          ))}
        </div>
        {tab === 'inbox' && (
          <section aria-label="Pilot and contact inbox" className="space-y-3">
            {inbox.length === 0 && <p className="text-sm text-[#475569]">Inbox is empty.</p>}
            {inbox.map((item) => (
              <div key={`${item.kind}-${item.id}`} className={cardCls}>
                <p className="font-semibold text-[#0F2747]">
                  {item.kind === 'pilot'
                    ? `Pilot request: ${item.organizationName ?? ''} (${item.contactName ?? ''}, ${item.contactEmail ?? ''})`
                    : `Contact: ${item.subject || 'message'} (${item.name ?? ''}, ${item.email ?? ''})`}
                </p>
                <p className="text-sm text-[#475569]">Status {item.status} · {new Date(item.createdAt).toLocaleString()}</p>
                <p className="mt-1 text-sm text-[#334155]">{item.message}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(['read', 'responded', 'closed'] as const).map((status) => (
                    <Button key={status} size="sm" variant="outline"
                      onClick={async () => {
                        try {
                          await api.adminInboxUpdate(item.kind, item.id, status, item.responseNote);
                          await load();
                        } catch (err) {
                          setError(errorText(err));
                        }
                      }}>
                      Mark {status}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}
        {tab === 'analytics' && analytics && (
          <section aria-label="Analytics" className="space-y-4">
            <p className="text-sm text-[#475569]">{analytics.method}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className={cardCls}><p className="text-2xl font-bold text-[#0F2747]">{analytics.totalReports}</p><p className="text-sm text-[#475569]">Reports in scope (demo excluded)</p></div>
              <div className={cardCls}><p className="text-2xl font-bold text-[#0F2747]">{analytics.medianModerationHours ?? 'n/a'}</p><p className="text-sm text-[#475569]">Median moderation hours ({analytics.moderatedCount} moderated)</p></div>
              <div className={cardCls}><p className="text-2xl font-bold text-[#0F2747]">{analytics.followUps.open}</p><p className="text-sm text-[#475569]">Open follow-ups of {analytics.followUps.total}</p></div>
              <div className={cardCls}><p className="text-2xl font-bold text-[#0F2747]">{analytics.openFlags}</p><p className="text-sm text-[#475569]">Open flags · {analytics.assignedReports} routed reports</p></div>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <CountTable title="By category" counts={analytics.byCategory} />
              <CountTable title="By state" counts={analytics.byState} />
              <CountTable title="By status" counts={analytics.byStatus} />
            </div>
          </section>
        )}
        {tab === 'audit' && (
          <section aria-label="Audit log" className={cardCls}>
            {auditRows.length === 0 && <p className="text-sm text-[#475569]">No audit entries in your scope.</p>}
            <ul className="space-y-2 text-sm">
              {auditRows.map((row) => (
                <li key={row.id} className="border-b border-slate-100 pb-2">
                  <span className="font-semibold text-[#0F2747]">{row.action}</span>{' '}
                  {row.targetType} {row.targetId} · {row.actorEmail ?? 'system'} ·{' '}
                  {new Date(row.createdAt).toLocaleString()}
                </li>
              ))}
            </ul>
          </section>
        )}
      </Gate>
    </Shell>
  );
};

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await api.notifications();
      setItems(result.results);
      setUnread(result.unread);
    } catch (err) {
      setError(errorText(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Shell
      title="Notifications"
      intro="In-app updates about your reports and assignments. Email, WhatsApp and SMS are only sent when those providers are configured; unconfigured channels are recorded as skipped, never claimed as sent."
    >
      <Gate roles={['reporter', 'moderator', 'agency_officer', 'admin']}>
        <ErrorNote error={error} />
        <div className="mb-4 flex items-center gap-3">
          <p className="text-sm text-[#475569]">{unread} unread</p>
          <Button size="sm" variant="outline"
            onClick={async () => {
              try {
                await api.notificationsReadAll();
                await load();
              } catch (err) {
                setError(errorText(err));
              }
            }}>
            Mark all read
          </Button>
        </div>
        <section aria-label="Your notifications" className="space-y-3">
          {items.length === 0 && <p className="text-sm text-[#475569]">No notifications yet.</p>}
          {items.map((item) => (
            <div key={item.id} className={`${cardCls} ${item.readAt ? 'opacity-70' : ''}`}>
              <p className="font-semibold text-[#0F2747]">{item.title}</p>
              <p className="text-sm text-[#475569]">
                {item.reportPublicId ?? ''} · {new Date(item.createdAt).toLocaleString()}
                {item.readAt ? ' · read' : ' · unread'}
              </p>
              <p className="mt-1 text-sm text-[#334155]">{item.body}</p>
              {!item.readAt && (
                <Button size="sm" variant="mint" className="mt-2"
                  onClick={async () => {
                    try {
                      await api.notificationRead(item.id);
                      await load();
                    } catch (err) {
                      setError(errorText(err));
                    }
                  }}>
                  Mark read
                </Button>
              )}
            </div>
          ))}
        </section>
      </Gate>
    </Shell>
  );
};
