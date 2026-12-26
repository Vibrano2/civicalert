import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { api, apiErrorText, validateEmail } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { Body, Button, ErrorNote, Field, Notice, Screen, UnconfiguredBanner } from '../src/lib/ui';

export default function LoginScreen() {
  const router = useRouter();
  const { signInWithToken } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!validateEmail(email)) return setError('Enter a valid email.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    setError(null);
    try {
      const res = await api.login(email.trim(), password, totpCode.trim() || undefined);
      await signInWithToken(res.token, res.user);
      if (res.totpEnrollmentRequired) {
        setNotice('Staff accounts must set up two-factor authentication.');
        router.push('/totp');
      } else {
        router.replace('/(tabs)/more');
      }
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>Staff with two-factor enabled must also enter their authenticator code.</Body>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secure />
      <Field
        label="Authenticator code (staff 2FA, if enabled)"
        value={totpCode}
        onChangeText={setTotpCode}
        keyboardType="numeric"
        placeholder="6-digit code"
      />
      <ErrorNote error={error} />
      <Notice text={notice} />
      <Button label="Sign in" busy={busy} onPress={() => void submit()} />
      <Button label="Sign in with email code instead" kind="ghost" onPress={() => router.push('/otp')} />
      <Button label="Create account" kind="ghost" onPress={() => router.push('/register')} />
    </Screen>
  );
}
