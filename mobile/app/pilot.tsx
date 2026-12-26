import React, { useState } from 'react';
import { View } from 'react-native';
import { api, apiErrorText, validateEmail } from '../src/lib/api';
import { NIGERIAN_STATES } from '../src/lib/content';
import {
  Body,
  Button,
  Chip,
  ErrorNote,
  Field,
  Notice,
  Screen,
  Small,
  Toggle,
  UnconfiguredBanner,
} from '../src/lib/ui';
import { spacing } from '../src/lib/theme';

const AGENCY_TYPES = ['Environmental protection', 'Waste management', 'State ministry', 'Local council', 'Other'];

export default function PilotScreen() {
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState(AGENCY_TYPES[0]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const errors: string[] = [];
    if (!organizationName.trim()) errors.push('Organisation name is required.');
    if (!contactName.trim()) errors.push('Contact name is required.');
    if (!validateEmail(contactEmail)) errors.push('Enter a valid official email.');
    if (!state) errors.push('Choose your state.');
    if (!agreed) errors.push('Please confirm you are authorised to request a pilot.');
    setError(errors.length ? errors.join('\n') : null);
    if (errors.length) return;
    setBusy(true);
    try {
      const res = await api.pilotRequest({
        organizationName: organizationName.trim(),
        organizationType,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        state,
        lga: lga.trim(),
        message: message.trim(),
        website: '',
      });
      setNotice(res.message);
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
        Agencies can request a pilot to receive and act on reports in their jurisdiction. A request
        never provisions access or roles automatically; CivicAlert verifies every pilot first.
      </Body>
      <Field label="Organisation name" value={organizationName} onChangeText={setOrganizationName} />
      <Small>Organisation type</Small>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {AGENCY_TYPES.map((t) => (
          <Chip key={t} label={t} selected={organizationType === t} onPress={() => setOrganizationType(t)} />
        ))}
      </View>
      <Field label="Contact name" value={contactName} onChangeText={setContactName} />
      <Field label="Official email" value={contactEmail} onChangeText={setContactEmail} keyboardType="email-address" />
      <Field label="Phone (optional)" value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" />
      <Small>State</Small>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {NIGERIAN_STATES.map((s) => (
          <Chip key={s.value} label={s.label} selected={state === s.value} onPress={() => setState(s.value)} />
        ))}
      </View>
      <Field label="LGA / jurisdiction (optional)" value={lga} onChangeText={setLga} />
      <Field label="Operational needs" value={message} onChangeText={setMessage} multiline />
      <Toggle
        label="I am authorised to request a pilot for this organisation."
        value={agreed}
        onValueChange={setAgreed}
      />
      <ErrorNote error={error} />
      <Notice text={notice} />
      <Button label="Send pilot request" busy={busy} onPress={() => void submit()} />
    </Screen>
  );
}
