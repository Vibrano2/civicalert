import React from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { hasRole } from '../../src/lib/api';
import { useAuth } from '../../src/lib/auth';
import { Body, Button, Card, H2, Screen, Small, UnconfiguredBanner } from '../../src/lib/ui';
import { colors } from '../../src/lib/theme';

function LinkRow({ label, hint, onPress }: { label: string; hint?: string; onPress: () => void }) {
  return (
    <Card onPress={onPress}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.navy }}>{label}</Text>
      {hint ? <Small>{hint}</Small> : null}
    </Card>
  );
}

export default function MoreScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  return (
    <Screen>
      <UnconfiguredBanner />
      {user ? (
        <Card>
          <H2>{user.displayName || user.email}</H2>
          <Small>
            {user.email} · roles: {user.roles.map((r) => r.role.replace(/_/g, ' ')).join(', ') || 'reporter'}
            {user.totpEnrolled ? ' · 2FA on' : ''}
          </Small>
          <Button label="Sign out" kind="ghost" onPress={() => void signOut()} />
        </Card>
      ) : (
        <Card>
          <H2>Account</H2>
          <Body muted>Reporting and tracking work without an account. Sign in for my reports, notifications and staff tools.</Body>
          <Button label="Sign in" onPress={() => router.push('/login')} />
          <Button label="Create account" kind="ghost" onPress={() => router.push('/register')} />
          <Button label="Sign in with email code" kind="ghost" onPress={() => router.push('/otp')} />
        </Card>
      )}

      {user && (
        <>
          <LinkRow label="My reports" onPress={() => router.push('/my-reports')} />
          <LinkRow label="Notifications" onPress={() => router.push('/notifications')} />
          <LinkRow label="Two-factor authentication (staff)" onPress={() => router.push('/totp')} />
        </>
      )}
      {hasRole(user, 'moderator', 'admin') && (
        <LinkRow label="Moderation queue" hint="Review, redact, publish, assign" onPress={() => router.push('/moderation')} />
      )}
      {hasRole(user, 'agency_officer') && (
        <LinkRow label="Agency dashboard" hint="Assigned reports and updates" onPress={() => router.push('/agency')} />
      )}
      {hasRole(user, 'admin') && (
        <LinkRow label="Admin" hint="Inbox, analytics, audit, roles" onPress={() => router.push('/admin')} />
      )}

      <LinkRow label="Report map" hint="Approximate pins and coordinates" onPress={() => router.push('/map')} />
      <LinkRow label="Authorities" hint="Illustrative routing categories" onPress={() => router.push('/authorities')} />
      <LinkRow label="Pilot request for agencies" onPress={() => router.push('/pilot')} />
      <LinkRow label="Know the law" onPress={() => router.push('/law')} />
      <LinkRow label="Contact CivicAlert" onPress={() => router.push('/contact')} />
      <LinkRow label="About" onPress={() => router.push('/about')} />
      <LinkRow label="Privacy" onPress={() => router.push('/privacy')} />
      <LinkRow label="Terms" onPress={() => router.push('/terms')} />
      <LinkRow label="Settings" hint="API connection and demo mode" onPress={() => router.push('/settings')} />
    </Screen>
  );
}
