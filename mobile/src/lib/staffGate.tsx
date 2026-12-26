import React from 'react';
import { useRouter } from 'expo-router';
import { Role, hasRole } from './api';
import { useAuth } from './auth';
import { Body, Button, Screen, UnconfiguredBanner } from './ui';

/** Role gate for staff screens. The server enforces scope + TOTP regardless. */
export function StaffGate({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <Screen>
        <Body muted>Checking your session…</Body>
      </Screen>
    );
  }
  if (!user) {
    return (
      <Screen>
        <UnconfiguredBanner />
        <Body>Sign in with a staff account to use this area.</Body>
        <Button label="Sign in" onPress={() => router.push('/login')} />
      </Screen>
    );
  }
  if (!hasRole(user, ...roles)) {
    return (
      <Screen>
        <Body>
          Your account ({user.email}) does not have the {roles.map((r) => r.replace(/_/g, ' ')).join(' / ')}{' '}
          role, so this area is unavailable. Roles are granted by an admin, scoped by state/LGA and category.
        </Body>
      </Screen>
    );
  }
  return <>{children}</>;
}
