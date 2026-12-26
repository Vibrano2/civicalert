import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { StaffReport, api, apiErrorText, formatDate } from '../../src/lib/api';
import { EventsTimeline } from '../../src/lib/reportUi';
import { StaffGate } from '../../src/lib/staffGate';
import {
  Body,
  Button,
  Card,
  Chip,
  ErrorNote,
  Field,
  H2,
  Loading,
  Notice,
  Screen,
  Small,
  StatusPill,
  Toggle,
  UnconfiguredBanner,
} from '../../src/lib/ui';
import { spacing } from '../../src/lib/theme';

const PRECISIONS = [
  { value: 'grid', label: 'Approximate pin' },
  { value: 'coarse', label: 'Coarser area pin' },
  { value: 'hidden', label: 'Hide pin' },
];

function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<StaffReport | null>(null);
  const [orgs, setOrgs] = useState<{ id: number; name: string; partnershipStatus: string }[]>([]);
  const [hints, setHints] = useState<StaffReport[]>([]);
  const [reason, setReason] = useState('');
  const [redactTitle, setRedactTitle] = useState('');
  const [redactDescription, setRedactDescription] = useState('');
  const [precision, setPrecision] = useState('grid');
  const [hideName, setHideName] = useState(true);
  const [canonicalId, setCanonicalId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [detail, orgData] = await Promise.all([api.moderationDetail(id), api.organizations()]);
      setReport(detail);
      setRedactTitle(detail.title);
      setRedactDescription(detail.description);
      setOrgs(orgData.results);
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(fn: () => Promise<unknown>, success: string) {
    if (!reason.trim()) {
      setError('Enter a reason first: every moderation action is audit-logged.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await fn();
      setNotice(success);
      setReason('');
      await load();
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (!report) {
    return (
      <Screen>
        <UnconfiguredBanner />
        <ErrorNote error={error} />
        {!error && <Loading />}
      </Screen>
    );
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Card>
        <StatusPill status={report.status} />
        <H2>{report.title}</H2>
        <Small>
          {report.publicId} · {report.category.label} · {report.state}
          {report.lga ? ` · ${report.lga}` : ''} · visibility {report.visibility} · {formatDate(report.createdAt)}
        </Small>
        <Body>{report.description}</Body>
        {report.reporterContact ? <Small>Reporter contact (private): {report.reporterContact}</Small> : null}
        {report.reporterNamePrivate ? <Small>Reporter name (private): {report.reporterNamePrivate}</Small> : null}
        {report.postcodeRaw ? (
          <Small>
            Postcode: {report.postcodeRaw} ({report.postcodeStatus.replace(/_/g, ' ')})
          </Small>
        ) : null}
        {report.assignedOrganization ? <Small>Routed internally to: {report.assignedOrganization.name}</Small> : null}
        <Small>
          Open flags: {report.openFlags ?? 0} · open follow-ups: {report.openFollowUps ?? 0}
        </Small>
      </Card>

      <Field
        label="Reason (required for every action, audit-logged)"
        value={reason}
        onChangeText={setReason}
        multiline
      />
      <ErrorNote error={error} />
      <Notice text={notice} />

      <Card>
        <H2>Photos ({report.media.length})</H2>
        {report.media.length === 0 && <Small>No photos attached.</Small>}
        {report.media.map((m) => (
          <View key={m.id} style={{ gap: spacing.sm }}>
            <Small>
              Photo {m.id.slice(0, 8)}… · {m.contentType} · {m.moderationStatus}
            </Small>
            <Button
              label="Approve photo"
              kind="ghost"
              busy={busy}
              onPress={() =>
                void act(() => api.moderationMedia(report.publicId, m.id, 'approved', reason.trim()), 'Photo approved.')
              }
            />
            <Button
              label="Reject photo"
              kind="danger"
              busy={busy}
              onPress={() =>
                void act(() => api.moderationMedia(report.publicId, m.id, 'rejected', reason.trim()), 'Photo rejected.')
              }
            />
          </View>
        ))}
        <Small>Publishing is blocked (409) while any photo is still pending.</Small>
      </Card>

      <Card>
        <H2>Redact before publishing</H2>
        <Field label="Public title" value={redactTitle} onChangeText={setRedactTitle} />
        <Field label="Public description" value={redactDescription} onChangeText={setRedactDescription} multiline />
        <Small>Location precision</Small>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {PRECISIONS.map((p) => (
            <Chip key={p.value} label={p.label} selected={precision === p.value} onPress={() => setPrecision(p.value)} />
          ))}
        </View>
        <Toggle label="Hide reporter name" value={hideName} onValueChange={setHideName} />
        <Button
          label="Save redaction"
          kind="navy"
          busy={busy}
          onPress={() =>
            void act(
              () =>
                api.moderationRedact(report.publicId, {
                  title: redactTitle.trim(),
                  description: redactDescription.trim(),
                  locationPrecision: precision,
                  hidePublicName: hideName,
                  reason: reason.trim(),
                }),
              'Redaction saved.',
            )
          }
        />
      </Card>

      <Card>
        <H2>Decision</H2>
        <Button
          label="Approve & publish"
          busy={busy}
          onPress={() => void act(() => api.moderationApprove(report.publicId, reason.trim()), 'Report published.')}
        />
        <Button
          label="Reject report"
          kind="danger"
          busy={busy}
          onPress={() => void act(() => api.moderationReject(report.publicId, reason.trim()), 'Report rejected.')}
        />
        <Field label="Merge into report ID (duplicate of)" value={canonicalId} onChangeText={setCanonicalId} placeholder="CA-2026-XXXXXXXX" autoCapitalize="characters" />
        <Button
          label="Merge as duplicate"
          kind="ghost"
          busy={busy}
          onPress={() =>
            void act(
              () => api.moderationMerge(report.publicId, canonicalId.trim().toUpperCase(), reason.trim()),
              'Report merged as duplicate.',
            )
          }
        />
        <Button
          label="Find duplicate hints"
          kind="ghost"
          onPress={() =>
            void api
              .duplicateHints(report.publicId)
              .then((d) => setHints(d.results))
              .catch((err) => setError(apiErrorText(err)))
          }
        />
        {hints.map((h) => (
          <Small key={h.publicId}>
            Possible duplicate: {h.publicId} · {h.title}
          </Small>
        ))}
      </Card>

      <Card>
        <H2>Route internally</H2>
        <Small>
          Assignment is internal routing only, never verified agency delivery or acknowledgement.
        </Small>
        {orgs.length === 0 && <Small>No organisations registered yet (admin can add them).</Small>}
        {orgs.map((org) => (
          <Button
            key={org.id}
            label={`Assign to ${org.name} (${org.partnershipStatus})`}
            kind="ghost"
            busy={busy}
            onPress={() =>
              void act(
                () => api.moderationAssign(report.publicId, { organizationId: org.id, reason: reason.trim() }),
                `Routed internally to ${org.name}. This is not verified agency delivery.`,
              )
            }
          />
        ))}
      </Card>

      <Card>
        <H2>History</H2>
        <EventsTimeline report={report} />
      </Card>
    </Screen>
  );
}

export default function ModerationDetailScreen() {
  return (
    <StaffGate roles={['moderator', 'admin']}>
      <Detail />
    </StaffGate>
  );
}
