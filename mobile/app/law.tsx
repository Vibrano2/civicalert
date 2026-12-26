import React, { useState } from 'react';
import { Linking } from 'react-native';
import { LEGAL_DISCLAIMER, LEGAL_RESOURCES } from '../src/lib/content';
import { Body, Button, Card, H2, Screen, Small, UnconfiguredBanner } from '../src/lib/ui';

export default function LawScreen() {
  const [openId, setOpenId] = useState<string | null>(LEGAL_RESOURCES[0]?.id ?? null);
  return (
    <Screen>
      <UnconfiguredBanner />
      <Body muted>Environmental laws relevant to the issues CivicAlert covers, in plain language.</Body>
      {LEGAL_RESOURCES.map((law) => {
        const open = openId === law.id;
        return (
          <Card key={law.id} onPress={() => setOpenId(open ? null : law.id)}>
            <H2>{law.title}</H2>
            <Small>
              {law.jurisdiction} · {law.citation} · {law.topic}
            </Small>
            {open && (
              <>
                <Body>{law.summary}</Body>
                {law.citizenRightsAndDuties.map((d) => (
                  <Body key={d}>• {d}</Body>
                ))}
                <Small>
                  Source: {law.officialSource} · checked {law.verifiedOn}
                </Small>
                <Button label="Open official source" kind="ghost" onPress={() => void Linking.openURL(law.sourceUrl)} />
              </>
            )}
            <Small>{open ? 'Tap to collapse' : 'Tap to expand'}</Small>
          </Card>
        );
      })}
      <Card>
        <Small>{LEGAL_DISCLAIMER}</Small>
      </Card>
    </Screen>
  );
}
