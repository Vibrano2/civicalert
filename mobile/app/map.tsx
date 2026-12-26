import React, { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { PublicReport, api, apiErrorText, externalMapsUrl, isApiConfigured } from '../src/lib/api';
import { Body, Button, Card, Empty, ErrorNote, Loading, Screen, Small, StatusPill, UnconfiguredBanner } from '../src/lib/ui';

/**
 * Map view without react-native-maps: that library needs a Google Maps API
 * key and native config (and does not run in Expo Go), so this screen lists
 * approved reports with their approximate (grid-snapped) coordinates and
 * opens each pin in the device's maps app. Documented in mobile/README.md.
 */
export default function MapScreen() {
  const router = useRouter();
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.publicReports({ pageSize: 100 });
      setReports(data.results);
      setError(null);
    } catch (err) {
      setReports([]);
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pinned = reports.filter((r) => r.publicLocation);
  const unpinned = reports.filter((r) => !r.publicLocation);

  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>
        Approximate pins only (grid-snapped to about 1.1 km). Tap a pin to open it in your maps app.
      </Body>
      <ErrorNote error={error} />
      {loading ? (
        <Loading />
      ) : reports.length === 0 ? (
        <Empty
          text={
            isApiConfigured()
              ? 'No approved public reports to pin yet.'
              : 'No pins can be loaded in this unconfigured build.'
          }
        />
      ) : (
        <>
          {pinned.map((r) => (
            <Card key={r.publicId}>
              <StatusPill status={r.status} />
              <Body>{r.title}</Body>
              <Small>
                {r.category.label} · {r.state}
                {r.lga ? ` · ${r.lga}` : ''} · {r.publicLocation!.lat.toFixed(3)},{' '}
                {r.publicLocation!.lng.toFixed(3)}
              </Small>
              <Button
                label="Open pin in Maps"
                kind="ghost"
                onPress={() =>
                  void Linking.openURL(
                    externalMapsUrl(r.publicLocation!.lat, r.publicLocation!.lng, r.title),
                  )
                }
              />
              <Button label="View report" kind="navy" onPress={() => router.push(`/report/${r.publicId}`)} />
            </Card>
          ))}
          {unpinned.length > 0 && (
            <Card>
              <Body>{unpinned.length} approved report(s) have hidden pins and are listed without coordinates:</Body>
              {unpinned.map((r) => (
                <Small key={r.publicId}>
                  {r.publicId} · {r.title} · {r.state}
                </Small>
              ))}
            </Card>
          )}
        </>
      )}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}
