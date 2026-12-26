import React, { useCallback, useEffect, useState } from 'react';
import { Image } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { PublicReport, api, apiBaseUrl, apiErrorText, formatDate } from '../../src/lib/api';
import { EventsTimeline, PublicPin } from '../../src/lib/reportUi';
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
  UnconfiguredBanner,
} from '../../src/lib/ui';
import { View } from 'react-native';
import { spacing } from '../../src/lib/theme';

const FLAG_REASONS = ['Inaccurate', 'Personal information visible', 'Duplicate', 'Offensive content', 'Other'];

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [flagReason, setFlagReason] = useState(FLAG_REASONS[0]);
  const [flagDetails, setFlagDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setReport(await api.publicReport(id));
    } catch (err) {
      setError(apiErrorText(err));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function flag() {
    if (!report) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.flagReport(report.publicId, flagReason, flagDetails.trim());
      setNotice(res.message);
      setFlagDetails('');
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
      <Card>
        <StatusPill status={report.status} />
        <H2>{report.title}</H2>
        <Small>
          {report.publicId} · {report.category.label} · {report.state}
          {report.lga ? ` · ${report.lga}` : ''} · {formatDate(report.createdAt)}
        </Small>
        {report.reporterName ? <Small>Reported by {report.reporterName}</Small> : <Small>Reporter name hidden</Small>}
        <Body>{report.description}</Body>
        <PublicPin report={report} />
        {report.media
          .filter((m) => m.downloadUrl)
          .map((m) => (
            <Image
              key={m.id}
              source={{ uri: m.downloadUrl!.startsWith('http') ? m.downloadUrl! : `${apiBaseUrl()}${m.downloadUrl}` }}
              style={{ width: '100%', height: 220, borderRadius: 12 }}
              resizeMode="cover"
            />
          ))}
      </Card>
      <Card>
        <H2>Updates</H2>
        <EventsTimeline report={report} />
      </Card>
      <Card>
        <H2>Flag this report</H2>
        <Small>Flags go to moderators. Flagging does not hide a report automatically.</Small>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {FLAG_REASONS.map((r) => (
            <Chip key={r} label={r} selected={flagReason === r} onPress={() => setFlagReason(r)} />
          ))}
        </View>
        <Field label="Details (optional)" value={flagDetails} onChangeText={setFlagDetails} multiline />
        <ErrorNote error={error} />
        <Notice text={notice} />
        <Button label="Send flag" kind="navy" busy={busy} onPress={() => void flag()} />
      </Card>
    </Screen>
  );
}
