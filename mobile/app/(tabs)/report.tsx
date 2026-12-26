import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import * as Location from 'expo-location';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CONSENT_VERSION,
  CreateReportResult,
  EMPTY_DRAFT,
  PhotoFile,
  ReportDraft,
  api,
  apiErrorText,
  appendPhoto,
  isApiConfigured,
  newIdempotencyKey,
  outsideNigeria,
  parseCoordinate,
  reportFormFields,
  validateReport,
  validateReportStep,
} from '../../src/lib/api';
import { NIGERIAN_STATES, REPORT_CATEGORIES } from '../../src/lib/content';
import { PhotoThumbs, pickPhotos } from '../../src/lib/reportUi';
import {
  Body,
  Button,
  Card,
  Chip,
  ErrorNote,
  Field,
  H1,
  H2,
  Notice,
  Screen,
  Small,
  Toggle,
  UnconfiguredBanner,
} from '../../src/lib/ui';
import { colors, spacing } from '../../src/lib/theme';

const STEPS = ['Category', 'Location', 'Details & photo', 'Your details', 'Review & consent'];

export default function ReportWizardScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ReportDraft>({
    ...EMPTY_DRAFT,
    category: params.category ?? '',
  });
  const [photos, setPhotos] = useState<PhotoFile[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CreateReportResult | null>(null);
  const [postcodeNote, setPostcodeNote] = useState<string | null>(null);

  const set = (patch: Partial<ReportDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const lat = parseCoordinate(draft.lat, -90, 90);
  const lng = parseCoordinate(draft.lng, -180, 180);
  const warnOutside = useMemo(
    () => lat !== null && lng !== null && outsideNigeria(lat, lng),
    [lat, lng],
  );

  async function useGps() {
    setErrors([]);
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      setErrors(['Location permission was not granted. Enter coordinates manually instead.']);
      return;
    }
    setBusy(true);
    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      set({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) });
      setNotice(
        `GPS captured${pos.coords.accuracy ? ` (accuracy about ${Math.round(pos.coords.accuracy)} m)` : ''}. Exact coordinates stay private; only an approximate pin can be published.`,
      );
    } catch {
      setErrors(['Could not get a GPS fix. Enter coordinates manually instead.']);
    } finally {
      setBusy(false);
    }
  }

  async function addPhotos(source: 'camera' | 'gallery') {
    const { photos: picked, error } = await pickPhotos(source, 5 - photos.length);
    if (error) setErrors([error]);
    if (picked.length) {
      const next = [...photos, ...picked].slice(0, 5);
      setPhotos(next);
      set({ photoCount: next.length });
    }
  }

  async function lookupPostcode() {
    setPostcodeNote(null);
    try {
      const res = await api.postcodeLookup(draft.postcode.trim());
      setPostcodeNote(
        res.message ??
          `Postcode status: ${res.verificationStatus}${res.locationDescription ? ` — ${res.locationDescription}` : ''}`,
      );
    } catch (err) {
      // Fail-closed: NIPOST lookup is unavailable without credentials.
      // The postcode is stored as entered and never claimed verified.
      setPostcodeNote(`${apiErrorText(err)} Your postcode will be saved as entered, unverified.`);
    }
  }

  function next() {
    const stepErrors = validateReportStep(step, draft);
    setErrors(stepErrors);
    if (stepErrors.length === 0) setStep(Math.min(step + 1, STEPS.length - 1));
  }

  async function submit() {
    const all = validateReport(draft);
    setErrors(all);
    if (all.length) return;
    setBusy(true);
    setNotice(null);
    try {
      const form = new FormData();
      for (const [k, v] of reportFormFields(draft, CONSENT_VERSION)) form.set(k, v);
      photos.forEach((p) => appendPhoto(form, 'photos', p));
      const res = await api.createReport(form, newIdempotencyKey());
      setResult(res);
    } catch (err) {
      setErrors([apiErrorText(err)]);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <Screen>
        <H1>Report submitted</H1>
        <Card>
          <Body>
            Report ID: <Text style={{ fontWeight: '800', color: colors.navy }}>{result.publicId}</Text>
          </Body>
          <Body>
            Status: {result.status.replace(/_/g, ' ')} · Visibility: {result.visibility.replace(/_/g, ' ')}.
            Nothing is public until moderators review it.
          </Body>
          {result.message ? <Body>{result.message}</Body> : null}
          {result.mediaErrors?.length ? (
            <Body>Some photos were rejected: {result.mediaErrors.join('; ')}</Body>
          ) : null}
        </Card>
        {result.trackingSecret ? (
          <Card>
            <H2>Your tracking secret — shown once</H2>
            <Text selectable style={{ fontSize: 18, fontWeight: '800', color: colors.navy }}>
              {result.trackingSecret}
            </Text>
            <Small>
              Save it now. It is not stored on our server in readable form and cannot be recovered.
              You need it with your report ID to track this report.
            </Small>
            <Button
              label="Copy ID + secret"
              onPress={() =>
                void Clipboard.setStringAsync(`${result.publicId}\n${result.trackingSecret}`).then(() =>
                  setNotice('Copied. Store it somewhere safe.'),
                )
              }
            />
            <Notice text={notice} />
          </Card>
        ) : null}
        <Button label="Track this report" kind="navy" onPress={() => router.push('/(tabs)/track')} />
        <Button
          label="Report another issue"
          kind="ghost"
          onPress={() => {
            setResult(null);
            setDraft({ ...EMPTY_DRAFT });
            setPhotos([]);
            setStep(0);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Small>
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </Small>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {STEPS.map((s, i) => (
          <View
            key={s}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              backgroundColor: i <= step ? colors.green : colors.border,
            }}
          />
        ))}
      </View>
      <ErrorNote error={errors.length ? errors.join('\n') : null} />
      <Notice text={notice} />

      {step === 0 && (
        <>
          <H2>What is the problem?</H2>
          {REPORT_CATEGORIES.map((c) => (
            <Card key={c.slug} onPress={() => set({ category: c.slug })}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: draft.category === c.slug ? colors.green : colors.navy }}>
                {draft.category === c.slug ? '✓ ' : ''}
                {c.title}
              </Text>
              <Body muted>{c.fullDescription}</Body>
            </Card>
          ))}
        </>
      )}

      {step === 1 && (
        <>
          <H2>Where is it?</H2>
          <Button label="Use my GPS location" busy={busy} onPress={() => void useGps()} />
          <Small>Or enter coordinates manually. Exact coordinates are private; publication uses an approximate pin.</Small>
          <Field label="Latitude" value={draft.lat} onChangeText={(v) => set({ lat: v })} keyboardType="decimal-pad" placeholder="e.g. 6.5244" />
          <Field label="Longitude" value={draft.lng} onChangeText={(v) => set({ lng: v })} keyboardType="decimal-pad" placeholder="e.g. 3.3792" />
          {warnOutside ? (
            <ErrorNote error="These coordinates look outside Nigeria. Check them before continuing." />
          ) : null}
          <Text style={{ fontWeight: '600', color: colors.navy }}>State</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {NIGERIAN_STATES.map((s) => (
              <Chip key={s.value} label={s.label} selected={draft.state === s.value} onPress={() => set({ state: s.value })} />
            ))}
          </View>
          <Field label="LGA (optional)" value={draft.lga} onChangeText={(v) => set({ lga: v })} />
          <Field label="Address / landmark (optional, private)" value={draft.address} onChangeText={(v) => set({ address: v })} />
        </>
      )}

      {step === 2 && (
        <>
          <H2>Details & photo</H2>
          <Field label="Title" value={draft.title} onChangeText={(v) => set({ title: v })} placeholder="e.g. Refuse heap blocking the gutter" />
          <Field
            label="Description"
            value={draft.description}
            onChangeText={(v) => set({ description: v })}
            multiline
            placeholder="What did you see, since when, and who is affected? Do not include phone numbers of other people."
            hint={`${draft.description.length}/4000 characters`}
          />
          <PhotoThumbs uris={photos.map((p) => p.uri)} />
          <Small>{photos.length}/5 photos. Photos are checked by moderators and metadata is stripped before any publication.</Small>
          <Button label="Take photo" kind="navy" disabled={photos.length >= 5} onPress={() => void addPhotos('camera')} />
          <Button label="Choose from gallery" kind="ghost" disabled={photos.length >= 5} onPress={() => void addPhotos('gallery')} />
          {photos.length ? (
            <Button
              label="Remove photos"
              kind="danger"
              onPress={() => {
                setPhotos([]);
                set({ photoCount: 0 });
              }}
            />
          ) : null}
        </>
      )}

      {step === 3 && (
        <>
          <H2>Your details</H2>
          <Toggle label="Hide my name publicly" value={draft.hidePublicName} onValueChange={(v) => set({ hidePublicName: v })} />
          {!draft.hidePublicName && (
            <Field label="Name to show publicly" value={draft.reporterName} onChangeText={(v) => set({ reporterName: v })} />
          )}
          <Field
            label="Contact (optional, never public)"
            value={draft.reporterContact}
            onChangeText={(v) => set({ reporterContact: v })}
            placeholder="Email or phone for follow-up"
            hint="Used only so CivicAlert can contact you about this report."
          />
          <Field
            label="Postcode (optional, 6 digits)"
            value={draft.postcode}
            onChangeText={(v) => set({ postcode: v.replace(/[^\d]/g, '').slice(0, 6) })}
            keyboardType="numeric"
            placeholder="e.g. 100001"
            hint="Stored as entered. Verification is unavailable until NIPOST access is approved; it is never claimed verified."
          />
          <Button label="Check postcode" kind="ghost" disabled={draft.postcode.length !== 6} onPress={() => void lookupPostcode()} />
          <Notice text={postcodeNote} />
        </>
      )}

      {step === 4 && (
        <>
          <H2>Review & consent</H2>
          <Card>
            <Body>Category: {REPORT_CATEGORIES.find((c) => c.slug === draft.category)?.title ?? draft.category}</Body>
            <Body>Title: {draft.title}</Body>
            <Body>
              Location: {draft.state}
              {draft.lga ? `, ${draft.lga}` : ''} ({draft.lat}, {draft.lng})
            </Body>
            <Body>Photos: {photos.length}</Body>
            <Body>Name: {draft.hidePublicName ? 'hidden publicly' : draft.reporterName}</Body>
            {draft.postcode ? <Body>Postcode: {draft.postcode} (unverified)</Body> : null}
          </Card>
          <Toggle
            label="I confirm this report is truthful to the best of my knowledge, the photos are mine to share, and CivicAlert may review, redact and publish an approximate version."
            value={draft.consent}
            onValueChange={(v) => set({ consent: v })}
          />
          {!isApiConfigured() ? (
            <Small>Submitting will fail honestly in this unconfigured build: nothing will be sent.</Small>
          ) : null}
        </>
      )}

      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        {step > 0 && (
          <View style={{ flex: 1 }}>
            <Button label="Back" kind="ghost" onPress={() => setStep(step - 1)} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          {step < STEPS.length - 1 ? (
            <Button label="Continue" onPress={next} />
          ) : (
            <Button label="Submit report" busy={busy} onPress={() => void submit()} />
          )}
        </View>
      </View>
    </Screen>
  );
}
