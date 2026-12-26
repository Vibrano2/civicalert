import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { api, apiErrorText, validateEmail, validatePassword } from '../src/lib/api';
import { Body, Button, ErrorNote, Field, Notice, Screen, UnconfiguredBanner } from '../src/lib/ui';

export default function RegisterScreen() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!validateEmail(email)) return setError('Enter a valid email.');
    const pwError = validatePassword(password);
    if (pwError) return setError(pwError);
    setBusy(true);
    setError(null);
    try {
      const res = await api.register(email.trim(), password, displayName.trim());
      setNotice(`${res.message} Then sign in.`);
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
        An account lets you see your reports and notifications. Reporting and tracking also work
        without one.
      </Body>
      <Field label="Display name (optional)" value={displayName} onChangeText={setDisplayName} />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="Password (at least 10 characters)" value={password} onChangeText={setPassword} secure />
      <ErrorNote error={error} />
      <Notice text={notice} />
      <Button label="Create account" busy={busy} onPress={() => void submit()} />
      <Button label="Already have an account? Sign in" kind="ghost" onPress={() => router.push('/login')} />
    </Screen>
  );
}
