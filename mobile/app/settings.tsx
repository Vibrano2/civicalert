import React, { useState } from 'react';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { api, apiBaseUrl, apiErrorText, isApiConfigured } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { Body, Button, Card, ErrorNote, H2, Notice, Screen, Small, UnconfiguredBanner } from '../src/lib/ui';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function checkApi() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.health();
      setNotice(`API reachable: ${res.status}`);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function logoutAll() {
    setBusy(true);
    try {
      await api.logoutAll();
      await signOut();
      setNotice('Signed out on all devices.');
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Card>
        <H2>API connection</H2>
        <Body>
          {isApiConfigured()
            ? `Connected build: ${apiBaseUrl()}`
            : 'Unconfigured / demo build: EXPO_PUBLIC_API_BASE_URL is not set, so nothing is transmitted and writes fail openly.'}
        </Body>
        <Small>Set EXPO_PUBLIC_API_BASE_URL at build time (see .env.example) and rebuild to connect.</Small>
        <Button label="Check API health" kind="ghost" busy={busy} onPress={() => void checkApi()} />
      </Card>
      <Card>
        <H2>Account</H2>
        {user ? (
          <>
            <Body>
              {user.email} · roles: {user.roles.map((r) => r.role.replace(/_/g, ' ')).join(', ') || 'reporter'}
            </Body>
            <Small>Your sign-in token is kept in the device secure store (Keychain/Keystore).</Small>
            <Button label="Sign out" kind="ghost" onPress={() => void signOut()} />
            <Button label="Sign out everywhere" kind="danger" busy={busy} onPress={() => void logoutAll()} />
          </>
        ) : (
          <>
            <Body muted>Not signed in.</Body>
            <Button label="Sign in" onPress={() => router.push('/login')} />
          </>
        )}
      </Card>
      <Card>
        <H2>About this build</H2>
        <Small>
          CivicAlert {Constants.expoConfig?.version ?? '1.0.0'} · package com.gadwaytech.civicalert ·
          native React Native (Expo) app, not a website wrapper.
        </Small>
        <Small>Push notifications are not enabled in this build; notifications are in-app only.</Small>
      </Card>
      <ErrorNote error={error} />
      <Notice text={notice} />
    </Screen>
  );
}
