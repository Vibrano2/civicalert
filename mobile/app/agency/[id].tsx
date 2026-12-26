import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { PhotoFile, StaffReport, api, apiErrorText, appendPhoto, formatDate } from '../../src/lib/api';
import { EventsTimeline, PhotoThumbs, pickPhotos } from '../../src/lib/reportUi';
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
  UnconfiguredBanner,
} from '../../src/lib/ui';
import { spacing } from '../../src/lib/theme';

const TRANSITIONS = [
  { value: 'under_review', label: 'Under review' },
  { value: 'in_progress', label: 'In progress (documented activity)' },
  { value: 'resolved', label: 'Resolved (outcome note or evidence)' },
  { value: 'closed_unverified', label: 'Closed, unverified' },
];

function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<StaffReport | null>(null);
  const [toStatus, setToStatus] = useState('under_review');
  const [reason, setReason] = useState('');
  const [publicNote, setPublicNote] = useState('');
  const [evidence, setEvidence] = useState<PhotoFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setReport(await api.agencyDetail(id));
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addEvidence(source: 'camera' | 'gallery') {
    const { photos, error: pickError } = await pickPhotos(source, 1);
    if (pickError) setError(pickError);
    if (photos[0]) setEvidence(photos[0]);
  }

  async function submit() {
    if (!report) return;
    if (!reason.trim()) return setError('A reason is required and audit-logged.');
    if (toStatus === 'in_progress' && !publicNote.trim() && !reason.trim())
      return setError('In progress requires a documented activity note.');
    if (toStatus === 'resolved' && !publicNote.trim() && !evidence)
      return setError('Resolved requires an outcome note or evidence photo.');
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.set('toStatus', toStatus);
      form.set('reason', reason.trim());
      form.set('publicNote', publicNote.trim());
      if (evidence) appendPhoto(form, 'photo', evidence);
      setReport(await api.agencyTransition(report.publicId, form));
      setNotice(`Report moved to ${toStatus.replace(/_/g, ' ')}; the update is attributed to you.`);
      setReason('');
      setPublicNote('');
      setEvidence(null);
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
          {report.lga ? ` · ${report.lga}` : ''} · {formatDate(report.createdAt)}
        </Small>
        <Body>{report.description}</Body>
      </Card>
      <Card>
        <H2>Record an update</H2>
        <View style={{ gap: spacing.sm }}>
          {TRANSITIONS.map((t) => (
            <Chip key={t.value} label={t.label} selected={toStatus === t.value} onPress={() => setToStatus(t.value)} />
          ))}
        </View>
        <Field label="Reason (required, audit-logged)" value={reason} onChangeText={setReason} multiline />
        <Field
          label="Public note (activity / outcome)"
          value={publicNote}
          onChangeText={setPublicNote}
          multiline
          placeholder="What was done, in plain language for the public timeline"
        />
        <PhotoThumbs uris={evidence ? [evidence.uri] : []} />
        <Button label="Take evidence photo" kind="ghost" onPress={() => void addEvidence('camera')} />
        <Button label="Choose evidence photo" kind="ghost" onPress={() => void addEvidence('gallery')} />
        <ErrorNote error={error} />
        <Notice text={notice} />
        <Button label="Submit update" busy={busy} onPress={() => void submit()} />
      </Card>
      <Card>
        <H2>History</H2>
        <EventsTimeline report={report} />
      </Card>
    </Screen>
  );
}

export default function AgencyDetailScreen() {
  return (
    <StaffGate roles={['agency_officer']}>
      <Detail />
    </StaffGate>
  );
}
