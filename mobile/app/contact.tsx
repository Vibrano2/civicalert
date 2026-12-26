import React, { useState } from 'react';
import { api, apiErrorText, validateEmail } from '../src/lib/api';
import { Body, Button, ErrorNote, Field, Notice, Screen, UnconfiguredBanner } from '../src/lib/ui';

export default function ContactScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    const errors: string[] = [];
    if (!name.trim()) errors.push('Your name is required.');
    if (!validateEmail(email)) errors.push('Enter a valid email so we can reply.');
    if (!subject.trim()) errors.push('Subject is required.');
    if (message.trim().length < 10) errors.push('Message is too short.');
    setError(errors.length ? errors.join('\n') : null);
    if (errors.length) return;
    setBusy(true);
    try {
      const res = await api.contact({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        website: '',
      });
      setNotice(res.message);
      setSubject('');
      setMessage('');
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
        For a specific report, use Track and request a follow-up instead. For emergencies, contact
        local emergency services first; CivicAlert is not an emergency service.
      </Body>
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <Field label="Subject" value={subject} onChangeText={setSubject} />
      <Field label="Message" value={message} onChangeText={setMessage} multiline />
      <ErrorNote error={error} />
      <Notice text={notice} />
      <Button label="Send message" busy={busy} onPress={() => void submit()} />
    </Screen>
  );
}
