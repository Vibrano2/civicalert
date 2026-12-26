import React from 'react';
import { useRouter } from 'expo-router';
import { AUTHORITY_DISCLAIMER, POTENTIAL_AUTHORITIES } from '../src/lib/content';
import { Body, Button, Card, H2, Screen, Small, UnconfiguredBanner } from '../src/lib/ui';

export default function AuthoritiesScreen() {
  const router = useRouter();
  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>
        These are illustrative categories of bodies that typically handle environmental reports.
        Listing a category is not a partnership, endorsement or verified routing arrangement.
      </Body>
      {POTENTIAL_AUTHORITIES.map((a) => (
        <Card key={a.id}>
          <H2>{a.name}</H2>
          <Small>
            {a.typicalJurisdiction} · {a.sampleOrgType}
          </Small>
          <Body>{a.description}</Body>
          {a.responsibilities.map((r) => (
            <Body key={r}>• {r}</Body>
          ))}
        </Card>
      ))}
      <Card>
        <Small>{AUTHORITY_DISCLAIMER}</Small>
      </Card>
      <Button label="Request a pilot for your agency" onPress={() => router.push('/pilot')} />
    </Screen>
  );
}
