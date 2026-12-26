import React, { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { api, apiErrorText, isStaff } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { Body, Button, Card, ErrorNote, Field, Notice, Screen, Small, UnconfiguredBanner } from '../src/lib/ui';
import { colors } from '../src/lib/theme';
import { Text } from 'react-native';

export default function TotpScreen() {
  const { user, refresh } = useAuth();
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUrl, setOtpauthUrl] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function enroll() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.totpEnroll();
      setSecret(res.secret);
      setOtpauthUrl(res.otpauthUrl);
      setNotice(res.message);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.totpVerify(code.trim());
      setNotice(res.message);
      setSecret(null);
      setCode('');
      await refresh();
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      const res = await api.totpDisable(code.trim());
      setNotice(res.message);
      setCode('');
      await refresh();
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <Screen>
        <UnconfiguredBanner />
        <Body>Sign in first. Two-factor setup is tied to your account.</Body>
      </Screen>
    );
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>
        {isStaff(user)
          ? 'Staff accounts must keep two-factor authentication enabled; staff endpoints require a TOTP-verified session.'
          : 'Two-factor authentication adds an authenticator code to your sign-in.'}
      </Body>
      <Card>
        <Body>Status: {user.totpEnrolled ? 'enabled' : 'not enabled'}</Body>
      </Card>
      {!user.totpEnrolled && !secret && (
        <Button label="Set up authenticator" busy={busy} onPress={() => void enroll()} />
      )}
      {secret && (
        <Card>
          <Body>Add this secret to your authenticator app, then enter the 6-digit code it shows:</Body>
          <Text selectable style={{ fontSize: 16, fontWeight: '800', color: colors.navy }}>
            {secret}
          </Text>
          {otpauthUrl ? <Text selectable style={{ fontSize: 12, color: colors.muted }}>{otpauthUrl}</Text> : null}
          <Button label="Copy secret" kind="ghost" onPress={() => void Clipboard.setStringAsync(secret)} />
        </Card>
      )}
      {(secret || user.totpEnrolled) && (
        <Field label="Authenticator code" value={code} onChangeText={setCode} keyboardType="numeric" placeholder="6-digit code" />
      )}
      {secret && <Button label="Verify and enable" busy={busy} onPress={() => void verify()} />}
      {user.totpEnrolled && (
        <Button label="Disable two-factor" kind="danger" busy={busy} onPress={() => void disable()} />
      )}
      <ErrorNote error={error} />
      <Notice text={notice} />
    </Screen>
  );
}
