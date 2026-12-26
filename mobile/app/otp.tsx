import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, apiErrorText, validateEmail } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { Body, Button, Chip, ErrorNote, Field, Notice, Screen, UnconfiguredBanner } from '../src/lib/ui';
import { spacing } from '../src/lib/theme';

export default function OtpScreen() {
  const router = useRouter();
  const { signInWithToken } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [purpose, setPurpose] = useState<'login' | 'verify'>('login');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function request() {
    if (!validateEmail(email)) return setError('Enter a valid email.');
    setBusy(true);
    setError(null);
    try {
      const res = await api.otpRequest(email.trim(), purpose);
      setNotice(res.message);
      setSent(true);
    } catch (err) {
      // 503 fail-closed when SMTP is unconfigured: say so, never fake a code.
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (code.trim().length < 4) return setError('Enter the code from your email.');
    setBusy(true);
    setError(null);
    try {
      const res = await api.otpVerify(email.trim(), code.trim(), purpose);
      await signInWithToken(res.token, res.user);
      router.replace('/(tabs)/more');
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
        We email a short code. If email sending is not configured on the server, this fails openly
        instead of pretending a code was sent.
      </Body>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Chip label="Sign in" selected={purpose === 'login'} onPress={() => setPurpose('login')} />
        <Chip label="Verify email" selected={purpose === 'verify'} onPress={() => setPurpose('verify')} />
      </View>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Button label={sent ? 'Resend code' : 'Email me a code'} busy={busy} onPress={() => void request()} />
      {sent && (
        <>
          <Field label="Code from email" value={code} onChangeText={setCode} keyboardType="numeric" />
          <Button label="Verify and sign in" kind="navy" busy={busy} onPress={() => void verify()} />
        </>
      )}
      <ErrorNote error={error} />
      <Notice text={notice} />
      <Button label="Use password instead" kind="ghost" onPress={() => router.push('/login')} />
    </Screen>
  );
}
