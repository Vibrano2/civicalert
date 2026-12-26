import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { PublicReport, api, apiErrorText, isApiConfigured } from '../../src/lib/api';
import { REPORT_CATEGORIES } from '../../src/lib/content';
import { ReportCard } from '../../src/lib/reportUi';
import { Button, Chip, Empty, ErrorNote, Loading, Screen, Small, UnconfiguredBanner } from '../../src/lib/ui';
import { spacing } from '../../src/lib/theme';

export default function PublicReportsScreen() {
  const router = useRouter();
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.publicReports({ category: category || undefined });
      setReports(data.results);
      setError(null);
    } catch (err) {
      setReports([]);
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen>
      <UnconfiguredBanner />
      <Small>Approved reports only. Pins are approximate; precise locations and contacts are never public.</Small>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Chip label="All" selected={!category} onPress={() => setCategory('')} />
        {REPORT_CATEGORIES.map((c) => (
          <Chip key={c.slug} label={c.title} selected={category === c.slug} onPress={() => setCategory(c.slug)} />
        ))}
      </View>
      <Button label="Map view (pins + coordinates)" kind="ghost" onPress={() => router.push('/map')} />
      <ErrorNote error={error} />
      {loading ? (
        <Loading />
      ) : reports.length === 0 ? (
        <Empty
          text={
            isApiConfigured()
              ? 'No approved public reports match yet.'
              : 'No reports can be loaded in this unconfigured build. Connect EXPO_PUBLIC_API_BASE_URL to see the live board.'
          }
        />
      ) : (
        reports.map((r) => (
          <ReportCard key={r.publicId} report={r} onPress={() => router.push(`/report/${r.publicId}`)} />
        ))
      )}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}
