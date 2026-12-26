import React from 'react';
import { Body, Card, H2, Screen, UnconfiguredBanner } from './ui';

/** About / privacy / terms content, kept honest about pilot status. */
export function StaticPage({ sections }: { sections: { title: string; body: string[] }[] }) {
  return (
    <Screen>
      <UnconfiguredBanner />
      {sections.map((s) => (
        <Card key={s.title}>
          <H2>{s.title}</H2>
          {s.body.map((p) => (
            <Body key={p}>{p}</Body>
          ))}
        </Card>
      ))}
    </Screen>
  );
}

export const ABOUT_SECTIONS = [
  {
    title: 'What CivicAlert is',
    body: [
      'CivicAlert helps people in Nigeria report environmental problems (illegal waste dumping, blocked drainage, flooding, sewage overflow and water pollution), have them reviewed and published safely, and track what happens next.',
      'CivicAlert is an independent civic-tech platform in pilot preparation. It is not a government service and does not claim official endorsement or agency integration unless a published agreement says so.',
    ],
  },
  {
    title: 'How reports are handled',
    body: [
      'Every report starts unpublished. Moderators review and can redact titles, descriptions, names and location precision before anything becomes public. Public pins are approximate (grid-snapped), and precise coordinates, addresses and contact details are never published.',
      'Internal assignment of a report to an organisation is routing only; it is not verified agency delivery or acknowledgement.',
    ],
  },
  {
    title: 'Not an emergency service',
    body: [
      'If anyone is in immediate danger, contact local emergency services first. CivicAlert reports are reviewed by moderators and are not monitored as an emergency channel.',
    ],
  },
];

export const PRIVACY_SECTIONS = [
  {
    title: 'What we collect',
    body: [
      'Report title, description, category, state/LGA, the coordinates you attach, optional address, optional postcode (stored as entered, unverified until NIPOST access is approved), optional photos, and optional contact details if you provide them.',
      'If you create an account: email, display name and a hashed password. Sign-in tokens are stored on the server only as hashes.',
    ],
  },
  {
    title: 'What is public',
    body: [
      'Only moderator-approved reports, with an approximate location pin, approved photos with metadata stripped, and your name only if you chose not to hide it. Precise GPS, address, contact details and hidden names are never in the public projection.',
      'Your tracking secret is shown once; only its hash is stored, so it cannot be recovered by us or by you.',
    ],
  },
  {
    title: 'Demo / unconfigured builds',
    body: [
      'If this build has no API configured, nothing you enter is transmitted. The app says so on screen instead of pretending to send.',
    ],
  },
  {
    title: 'Your choices',
    body: [
      'You can report as a guest, hide your public name, and flag public content that exposes personal information. Contact CivicAlert to ask about your data; retention and NDPR review are part of pilot preparation and will be published before live launch.',
    ],
  },
];

export const TERMS_SECTIONS = [
  {
    title: 'Using CivicAlert',
    body: [
      'Submit only truthful reports and photos you have the right to share. Do not include other people\u2019s personal information, and do not use CivicAlert to harass or defame anyone.',
      'Moderators may redact, reject, merge duplicates or hide reports that break these rules. Repeated abuse can be rate-limited or blocked.',
    ],
  },
  {
    title: 'No guarantee of resolution',
    body: [
      'CivicAlert records and routes reports; it cannot guarantee that any authority will act or that a problem will be fixed. Status updates reflect what moderators and participating officers record.',
    ],
  },
  {
    title: 'Pilot status',
    body: [
      'CivicAlert is in pilot preparation. Features, availability and these terms may change before live launch; the published version in the app and on the website applies.',
    ],
  },
];
