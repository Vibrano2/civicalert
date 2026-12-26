import React, { useState } from 'react';
import { ReporterReport, api, apiErrorText, formatDate, validateTracking } from '../../src/lib/api';
import { EventsTimeline, PublicPin } from '../../src/lib/reportUi';
import {
  Body,
  Button,
  Card,
  ErrorNote,
  Field,
  H2,
  Notice,
  Screen,
  Small,
  StatusPill,
  UnconfiguredBanner,
} from '../../src/lib/ui';

export default function TrackScreen() {
  const [publicId, setPublicId] = useState('');
  const [secret, setSecret] = useState('');
  const [report, setReport] = useState<ReporterReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState('');

  async function track() {
    const errors = validateTracking(publicId, secret);
    setError(errors.length ? errors.join('\n') : null);
    if (errors.length) return;
    setBusy(true);
    setNotice(null);
    try {
      setReport(await api.trackReport(publicId.trim().toUpperCase(), secret.trim()));
    } catch (err) {
      setReport(null);
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function followUp() {
    if (!report) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api.followUp(report.publicId, {
        reason: reason.trim() || undefined,
        trackingSecret: secret.trim(),
      });
      setNotice(res.message);
      setReason('');
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>
        Enter the report ID and the tracking secret shown once when you submitted. The secret is
        checked on the server; it is not stored in the app.
      </Body>
      <Field label="Report ID" value={publicId} onChangeText={setPublicId} placeholder="CA-2026-XXXXXXXX" autoCapitalize="characters" />
      <Field label="Tracking secret" value={secret} onChangeText={setSecret} placeholder="Your one-time secret" secure autoCapitalize="none" />
      <Button label="Track report" busy={busy} onPress={() => void track()} />
      <ErrorNote error={error} />
      <Notice text={notice} />
      {report && (
        <>
          <Card>
            <StatusPill status={report.status} />
            <H2>{report.title}</H2>
            <Small>
              {report.publicId} · {report.category.label} · {report.state}
              {report.lga ? ` · ${report.lga}` : ''} · submitted {formatDate(report.createdAt)}
            </Small>
            <Body>{report.description}</Body>
            <Small>
              Visibility: {report.visibility.replace(/_/g, ' ')}
              {report.visibility === 'pending_review' ? ' — not public yet.' : ''}
            </Small>
            <PublicPin report={report} />
          </Card>
          <Card>
            <H2>Updates</H2>
            <EventsTimeline report={report} />
          </Card>
          <Card>
            <H2>Request a follow-up</H2>
            <Small>One follow-up per report per day. Use it if nothing has changed.</Small>
            <Field label="Reason (optional)" value={reason} onChangeText={setReason} multiline />
            <Button label="Request follow-up" kind="navy" busy={busy} onPress={() => void followUp()} />
          </Card>
        </>
      )}
    </Screen>
  );
}
