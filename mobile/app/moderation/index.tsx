import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlagItem, FollowUpItem, StaffReport, api, apiErrorText } from '../../src/lib/api';
import { ReportCard } from '../../src/lib/reportUi';
import { StaffGate } from '../../src/lib/staffGate';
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
  Toggle,
} from '../../src/lib/ui';
import { spacing } from '../../src/lib/theme';

const VISIBILITIES = [
  { value: 'pending_review', label: 'Pending review' },
  { value: 'public', label: 'Public' },
  { value: 'redacted', label: 'Redacted' },
  { value: 'rejected', label: 'Rejected' },
  { value: '', label: 'All' },
];

function Queue() {
  const router = useRouter();
  const [visibility, setVisibility] = useState('pending_review');
  const [reports, setReports] = useState<StaffReport[]>([]);
  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [flagReason, setFlagReason] = useState('');
  const [hideOnAction, setHideOnAction] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [queue, flagData, fuData] = await Promise.all([
        api.moderationQueue(visibility),
        api.moderationFlags(),
        api.staffFollowUps(),
      ]);
      setReports(queue.results);
      setFlags(flagData.results);
      setFollowUps(fuData.results);
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, [visibility]);

  useEffect(() => {
    void load();
  }, [load]);

  async function reviewFlag(flag: FlagItem, outcome: 'dismiss' | 'action') {
    if (!flagReason.trim()) return setError('Enter a reason for the flag decision (audit-logged).');
    try {
      await api.flagReview(flag.id, outcome, flagReason.trim(), outcome === 'action' && hideOnAction);
      setNotice(`Flag ${outcome === 'dismiss' ? 'dismissed' : 'actioned'} for ${flag.reportPublicId}.`);
      setFlagReason('');
      await load();
    } catch (err) {
      setError(apiErrorText(err));
    }
  }

  async function handleFollowUp(item: FollowUpItem) {
    try {
      await api.followUpHandle(item.id);
      setNotice(`Follow-up for ${item.reportPublicId} marked handled.`);
      await load();
    } catch (err) {
      setError(apiErrorText(err));
    }
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>Scoped to your state/LGA and categories. Publishing requires every photo decided first.</Body>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {VISIBILITIES.map((v) => (
          <Chip key={v.value || 'all'} label={v.label} selected={visibility === v.value} onPress={() => setVisibility(v.value)} />
        ))}
      </View>
      <ErrorNote error={error} />
      <Notice text={notice} />
      {loading ? (
        <Loading />
      ) : reports.length === 0 ? (
        <Empty text="No reports in this queue within your scope." />
      ) : (
        reports.map((r) => (
          <ReportCard key={r.publicId} report={r} onPress={() => router.push(`/moderation/${r.publicId}`)} />
        ))
      )}

      <H2>Open flags ({flags.length})</H2>
      {flags.length === 0 ? (
        <Empty text="No open flags." />
      ) : (
        <>
          <Field label="Flag decision reason (required)" value={flagReason} onChangeText={setFlagReason} />
          <Toggle label="Hide report when actioning a flag" value={hideOnAction} onValueChange={setHideOnAction} />
          {flags.map((f) => (
            <Card key={f.id}>
              <Body>
                {f.reportPublicId} · {f.reason}
              </Body>
              {f.details ? <Small>{f.details}</Small> : null}
              <Button label="Dismiss flag" kind="ghost" onPress={() => void reviewFlag(f, 'dismiss')} />
              <Button label="Action flag" kind="navy" onPress={() => void reviewFlag(f, 'action')} />
            </Card>
          ))}
        </>
      )}

      <H2>Open follow-ups ({followUps.length})</H2>
      {followUps.length === 0 ? (
        <Empty text="No open follow-ups." />
      ) : (
        followUps.map((f) => (
          <Card key={f.id}>
            <Body>
              {f.reportPublicId} · {f.reason || 'follow-up requested'}
            </Body>
            <Button label="Mark handled" kind="ghost" onPress={() => void handleFollowUp(f)} />
          </Card>
        ))
      )}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}

export default function ModerationQueueScreen() {
  return (
    <StaffGate roles={['moderator', 'admin']}>
      <Queue />
    </StaffGate>
  );
}
