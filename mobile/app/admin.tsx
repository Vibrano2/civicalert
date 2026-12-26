import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  Analytics,
  AuditRow,
  InboxItem,
  Role,
  RoleAssignment,
  api,
  apiErrorText,
  formatDate,
  validateEmail,
} from '../src/lib/api';
import { REPORT_CATEGORIES } from '../src/lib/content';
import { StaffGate } from '../src/lib/staffGate';
import {
  Body,
  Button,
  Card,
  Chip,
  Empty,
  ErrorNote,
  Field,
  H2,
  Loading,
  Notice,
  Screen,
  Small,
  UnconfiguredBanner,
} from '../src/lib/ui';
import { spacing } from '../src/lib/theme';

type Section = 'inbox' | 'analytics' | 'audit' | 'roles';
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'analytics', label: 'Analytics' },
  { value: 'audit', label: 'Audit log' },
  { value: 'roles', label: 'Roles & orgs' },
];
const ROLES: Role[] = ['reporter', 'moderator', 'agency_officer', 'admin'];
const INBOX_STATUSES = ['read', 'responded', 'closed'];

function Counts({ title, data }: { title: string; data: Record<string, number> }) {
  const entries = Object.entries(data);
  return (
    <Card>
      <H2>{title}</H2>
      {entries.length === 0 ? (
        <Small>No data yet.</Small>
      ) : (
        entries.map(([k, v]) => (
          <Body key={k}>
            {k.replace(/_/g, ' ')}: {v}
          </Body>
        ))
      )}
    </Card>
  );
}

function Admin() {
  const [section, setSection] = useState<Section>('inbox');
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [roles, setRoles] = useState<RoleAssignment[]>([]);
  const [orgs, setOrgs] = useState<{ id: number; name: string; partnershipStatus: string }[]>([]);
  const [responseNote, setResponseNote] = useState('');
  const [grantEmail, setGrantEmail] = useState('');
  const [grantRole, setGrantRole] = useState<Role>('moderator');
  const [grantState, setGrantState] = useState('');
  const [grantLga, setGrantLga] = useState('');
  const [grantCategories, setGrantCategories] = useState<string[]>([]);
  const [orgName, setOrgName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (section === 'inbox') setInbox((await api.adminInbox()).results);
      if (section === 'analytics') setAnalytics(await api.adminAnalytics());
      if (section === 'audit') setAudit((await api.adminAudit()).results);
      if (section === 'roles') {
        const [roleData, orgData] = await Promise.all([api.roleAssignments(), api.organizations()]);
        setRoles(roleData.results);
        setOrgs(orgData.results);
      }
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>, success: string) {
    setError(null);
    try {
      await fn();
      setNotice(success);
      await load();
    } catch (err) {
      setError(apiErrorText(err));
    }
  }

  async function grant() {
    if (!validateEmail(grantEmail)) return setError('Enter the account email to grant a role to.');
    await act(
      () =>
        api.grantRole({
          email: grantEmail.trim(),
          role: grantRole,
          scopeState: grantState.trim(),
          scopeLga: grantLga.trim(),
          categories: grantCategories,
        }),
      `Granted ${grantRole.replace(/_/g, ' ')} to ${grantEmail.trim()} (scoped, audit-logged).`,
    );
    setGrantEmail('');
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {SECTIONS.map((s) => (
          <Chip key={s.value} label={s.label} selected={section === s.value} onPress={() => setSection(s.value)} />
        ))}
      </View>
      <ErrorNote error={error} />
      <Notice text={notice} />
      {loading ? (
        <Loading />
      ) : section === 'inbox' ? (
        inbox.length === 0 ? (
          <Empty text="Inbox is empty. Pilot and contact requests land here." />
        ) : (
          <>
            <Field label="Response note (for responded/closed)" value={responseNote} onChangeText={setResponseNote} multiline />
            {inbox.map((item) => (
              <Card key={`${item.kind}-${item.id}`}>
                <Body>
                  {item.kind === 'pilot' ? 'Pilot request' : 'Contact'} · {item.status} · {formatDate(item.createdAt)}
                </Body>
                <Small>
                  {item.organizationName ?? item.subject ?? ''}{' '}
                  {item.contactName ?? item.name ?? ''} · {item.contactEmail ?? item.email ?? ''}
                  {item.state ? ` · ${item.state}` : ''}
                </Small>
                <Body>{item.message}</Body>
                {item.responseNote ? <Small>Note: {item.responseNote}</Small> : null}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {INBOX_STATUSES.map((status) => (
                    <Chip
                      key={status}
                      label={`Mark ${status}`}
                      onPress={() =>
                        void act(
                          () => api.adminInboxUpdate(item.kind, item.id, status, responseNote.trim()),
                          `Inbox item marked ${status}.`,
                        )
                      }
                    />
                  ))}
                </View>
              </Card>
            ))}
          </>
        )
      ) : section === 'analytics' && analytics ? (
        <>
          <Card>
            <H2>{analytics.totalReports} reports</H2>
            <Small>
              {analytics.method}
              {analytics.demoExcluded ? ' Demo data excluded.' : ''}
            </Small>
            <Body>Assigned reports: {analytics.assignedReports}</Body>
            <Body>Open flags: {analytics.openFlags}</Body>
            <Body>
              Follow-ups: {analytics.followUps.open} open / {analytics.followUps.total} total
            </Body>
            <Body>
              Median moderation time:{' '}
              {analytics.medianModerationHours === null
                ? 'not enough moderated reports yet'
                : `${analytics.medianModerationHours} hours (${analytics.moderatedCount} moderated)`}
            </Body>
          </Card>
          <Counts title="By category" data={analytics.byCategory} />
          <Counts title="By state" data={analytics.byState} />
          <Counts title="By status" data={analytics.byStatus} />
          <Counts title="By visibility" data={analytics.byVisibility} />
        </>
      ) : section === 'audit' ? (
        audit.length === 0 ? (
          <Empty text="No audit entries in your scope yet." />
        ) : (
          audit.map((row) => (
            <Card key={row.id}>
              <Body>{row.action}</Body>
              <Small>
                {row.targetType} {row.targetId} · {row.actorEmail ?? 'system'} · {formatDate(row.createdAt)}
              </Small>
            </Card>
          ))
        )
      ) : (
        <>
          <Card>
            <H2>Grant a role</H2>
            <Small>
              Scoped admins grant only inside their scope and cannot grant admin. Nobody can change
              their own roles. Empty state = nationwide; no categories = all categories in scope.
            </Small>
            <Field label="Account email" value={grantEmail} onChangeText={setGrantEmail} keyboardType="email-address" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {ROLES.map((r) => (
                <Chip key={r} label={r.replace(/_/g, ' ')} selected={grantRole === r} onPress={() => setGrantRole(r)} />
              ))}
            </View>
            <Field label="Scope state (empty = nationwide)" value={grantState} onChangeText={setGrantState} />
            <Field label="Scope LGA (optional)" value={grantLga} onChangeText={setGrantLga} />
            <Small>Categories (none selected = all)</Small>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {REPORT_CATEGORIES.map((c) => (
                <Chip
                  key={c.slug}
                  label={c.title}
                  selected={grantCategories.includes(c.slug)}
                  onPress={() =>
                    setGrantCategories((prev) =>
                      prev.includes(c.slug) ? prev.filter((s) => s !== c.slug) : [...prev, c.slug],
                    )
                  }
                />
              ))}
            </View>
            <Button label="Grant role" onPress={() => void grant()} />
          </Card>
          {roles.map((r) => (
            <Card key={r.id}>
              <Body>
                {r.userEmail} · {r.role.replace(/_/g, ' ')}
              </Body>
              <Small>
                Scope: {r.scopeState || 'nationwide'}
                {r.scopeLga ? ` / ${r.scopeLga}` : ''} · categories:{' '}
                {r.categories.length ? r.categories.join(', ') : 'all'} · {r.isActive ? 'active' : 'inactive'}
              </Small>
              {r.isActive && (
                <Button
                  label="Revoke"
                  kind="danger"
                  onPress={() => void act(() => api.revokeRole(r.id), `Revoked role for ${r.userEmail}.`)}
                />
              )}
            </Card>
          ))}
          <Card>
            <H2>Organisations</H2>
            <Small>Creating an organisation never marks it as a partner.</Small>
            {orgs.map((o) => (
              <Body key={o.id}>
                {o.name} · {o.partnershipStatus}
              </Body>
            ))}
            <Field label="New organisation name" value={orgName} onChangeText={setOrgName} />
            <Button
              label="Create organisation"
              kind="navy"
              onPress={() => {
                if (!orgName.trim()) return setError('Enter an organisation name.');
                void act(() => api.createOrganization({ name: orgName.trim() }), `Organisation ${orgName.trim()} created (not a partner).`);
                setOrgName('');
              }}
            />
          </Card>
        </>
      )}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}

export default function AdminScreen() {
  return (
    <StaffGate roles={['admin']}>
      <Admin />
    </StaffGate>
  );
}
