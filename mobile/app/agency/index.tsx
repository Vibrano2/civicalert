import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { FollowUpItem, StaffReport, api, apiErrorText } from '../../src/lib/api';
import { ReportCard } from '../../src/lib/reportUi';
import { StaffGate } from '../../src/lib/staffGate';
import { Body, Button, Card, Empty, ErrorNote, H2, Loading, Screen, Small, UnconfiguredBanner } from '../../src/lib/ui';

function Queue() {
  const router = useRouter();
  const [reports, setReports] = useState<StaffReport[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [queue, fu] = await Promise.all([api.agencyQueue(), api.agencyFollowUps()]);
      setReports(queue.results);
      setFollowUps(fu.results);
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>
        Only reports assigned to you or your organisation, inside your scope. Publishing and
        moderation stay with CivicAlert moderators, and you cannot resolve a report you submitted.
      </Body>
      <ErrorNote error={error} />
      {loading ? (
        <Loading />
      ) : reports.length === 0 ? (
        <Empty text="No reports are assigned to you yet." />
      ) : (
        reports.map((r) => (
          <ReportCard key={r.publicId} report={r} onPress={() => router.push(`/agency/${r.publicId}`)} />
        ))
      )}
      <H2>Follow-ups on assigned reports ({followUps.length})</H2>
      {followUps.length === 0 ? (
        <Empty text="No follow-ups on assigned reports." />
      ) : (
        followUps.map((f) => (
          <Card key={f.id}>
            <Body>{f.reportPublicId}</Body>
            <Small>
              {f.status} · {f.reason || 'follow-up requested'}
            </Small>
          </Card>
        ))
      )}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}

export default function AgencyQueueScreen() {
  return (
    <StaffGate roles={['agency_officer']}>
      <Queue />
    </StaffGate>
  );
}
