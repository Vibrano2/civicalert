import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PublicStats, api, apiErrorText, isApiConfigured } from '../../src/lib/api';
import { REPORT_CATEGORIES } from '../../src/lib/content';
import { Body, Button, Card, ErrorNote, H1, H2, Screen, Small, UnconfiguredBanner } from '../../src/lib/ui';
import { colors, radius, spacing } from '../../src/lib/theme';

export default function HomeScreen() {
  const router = useRouter();
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isApiConfigured()) return;
    try {
      setStats(await api.publicStats());
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Screen>
      <UnconfiguredBanner />
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>See it. Report it. Track it.</Text>
        <Text style={styles.heroBody}>
          Report illegal dumping, blocked drainage, flooding, sewage and water pollution in Nigeria.
          Reports are reviewed before anything is published, and your exact location and contact
          details are never shown publicly.
        </Text>
        <Button label="Report an issue" onPress={() => router.push('/(tabs)/report')} />
        <Button label="Track my report" kind="ghost" onPress={() => router.push('/(tabs)/track')} />
      </View>

      <H2>Public statistics</H2>
      <ErrorNote error={error} />
      {stats ? (
        <Card>
          <Text style={styles.bigNumber}>{stats.totalApproved}</Text>
          <Body>approved public reports</Body>
          <Small>{stats.method}</Small>
          {Object.entries(stats.byStatus).map(([k, v]) => (
            <Small key={k}>
              {k.replace(/_/g, ' ')}: {v}
            </Small>
          ))}
        </Card>
      ) : (
        <Card>
          <Body muted>
            {isApiConfigured()
              ? 'Statistics are loading or unavailable right now. No figures are shown until the API answers.'
              : 'Statistics unavailable in this unconfigured build. No figures are invented.'}
          </Body>
        </Card>
      )}

      <H2>What you can report</H2>
      {REPORT_CATEGORIES.map((c) => (
        <Card key={c.slug} onPress={() => router.push({ pathname: '/(tabs)/report', params: { category: c.slug } })}>
          <Text style={styles.catTitle}>{c.title}</Text>
          <Body muted>{c.shortDescription}</Body>
        </Card>
      ))}

      <Card>
        <H2>How it works</H2>
        <Body>1. Submit with a photo and location. You get a report ID and a one-time tracking secret.</Body>
        <Body>2. Moderators review and redact before publishing an approximate pin.</Body>
        <Body>3. Track progress with your ID and secret, and request a follow-up if it stalls.</Body>
        <Small>
          CivicAlert is an independent civic-tech platform. Internal routing to an organisation is
          not verified agency delivery or endorsement.
        </Small>
      </Card>
      <Button label="Browse public reports" kind="navy" onPress={() => router.push('/(tabs)/reports')} />
      <Button label="Know the law" kind="ghost" onPress={() => router.push('/law')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.navy,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  heroTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
  heroBody: { fontSize: 15, lineHeight: 22, color: '#DCE8F2' },
  bigNumber: { fontSize: 40, fontWeight: '800', color: colors.green },
  catTitle: { fontSize: 16, fontWeight: '700', color: colors.navy },
});
