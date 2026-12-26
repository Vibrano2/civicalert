import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ReporterReport, api, apiErrorText } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { EventsTimeline, ReportCard } from '../src/lib/reportUi';
import { Body, Button, Card, Empty, ErrorNote, Loading, Screen, UnconfiguredBanner } from '../src/lib/ui';

export default function MyReportsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [reports, setReports] = useState<ReporterReport[]>([]);
  const [selected, setSelected] = useState<ReporterReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.myReports();
      setReports(data.results);
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!user) {
    return (
      <Screen>
        <UnconfiguredBanner />
        <Body>Sign in to see reports linked to your account. Guest reports are tracked with ID + secret.</Body>
        <Button label="Sign in" onPress={() => router.push('/login')} />
        <Button label="Track a guest report" kind="ghost" onPress={() => router.push('/(tabs)/track')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <ErrorNote error={error} />
      {loading ? (
        <Loading />
      ) : reports.length === 0 ? (
        <Empty text="No reports linked to this account yet." />
      ) : (
        reports.map((r) => (
          <ReportCard key={r.publicId} report={r} onPress={() => setSelected(selected?.publicId === r.publicId ? null : r)} />
        ))
      )}
      {selected && (
        <Card>
          <Body>{selected.description}</Body>
          <EventsTimeline report={selected} />
        </Card>
      )}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}
