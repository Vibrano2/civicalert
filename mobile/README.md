# CivicAlert Mobile (slice 11)

Real React Native app (Expo SDK 58, expo-router, TypeScript) — **not** a
WebView/website wrapper. Native tab/card layout, distinct from the website,
brand `#0B7A3E` / `#0F2747` / `#E8F5EC`. App name **CivicAlert**, Android
package / iOS bundle ID **`com.gadwaytech.civicalert`**. Icon/splash/adaptive
icon derived from `public/assets/brand/logo-icon.png` (512px source, upscaled
to 1024px in `assets/`).

Status: **built locally, uncommitted, not deployed, no APK yet.**
Slice 12 aligned web category slugs to this app's canonical set and
added mobile typecheck/tests to CI; no mobile code change was needed.

## Run / verify

```bash
cd mobile
npm install
npm run typecheck        # tsc --noEmit
npm test                 # node --test unit tests for src/lib/core.ts
npx expo export --platform android   # JS/Hermes bundle check (dist/, gitignored)
npm start                # Expo Go / dev client
```

## API wiring

- Base URL: `EXPO_PUBLIC_API_BASE_URL` (see `.env.example`), e.g.
  `https://api.civicalert.site`; the client appends `/api/v1`.
- **Unset = honest unconfigured/demo state**: banner on screens, content
  browsable, every write fails with a clear "not configured, nothing was
  transmitted" error. No fake data, no fake success.
- Bearer token in `expo-secure-store` (Keychain/Keystore), localStorage
  fallback on web. Server stores only the token hash.
- Typed client in `src/lib/api.ts`; pure shapes/validation in
  `src/lib/core.ts` (unit-tested); static content parity in
  `src/lib/content.ts`.

> Category slugs are the canonical backend/PRD set (`illegal-dumping`,
> `sewage-overflow`, `other-environmental`, 6 categories). Web was
> aligned to the same slugs in slice 12 (it previously sent
> `illegal-waste`/`sewage`, which the API rejects).

## Screens (25 routes)

Tabs: Home (public stats), Public reports, Report wizard (5 steps: category,
GPS via expo-location + manual lat/lng + state/LGA, title/description +
camera/gallery photos via expo-image-picker, hide-name/contact/postcode with
fail-closed NIPOST lookup, review/consent, one-time tracking secret with
copy), Track (ID + secret, follow-up), More (role-gated menu).

Stack: report detail + flag, map (see below), authorities (illustrative) +
pilot request, contact, know-the-law (5 resources, parity with web),
about/privacy/terms, login (incl. staff TOTP code), register, email-OTP
(fail-closed 503 surfaced), TOTP enroll/verify/disable, my reports,
notifications (in-app, read/read-all), moderation queue (visibility filter,
flags review, follow-ups) + moderation detail (redact, photo approve/reject,
publish/reject/merge/duplicate hints/assign), agency queue + detail
(transitions + evidence photo), admin (inbox, analytics, audit, role
grant/revoke, organisations), settings (API URL/health, logout/logout-all,
demo-mode info).

Role gating is client-side for navigation only; the server enforces scope
(state/LGA/category) and staff TOTP on every endpoint.

## Map decision

`react-native-maps` is **not** used: it needs a Google Maps API key, native
config, and does not run in Expo Go. The map screen lists approved reports
with approximate (grid-snapped) coordinates and opens each pin in the
device's maps app. Revisit if the owner supplies a Maps API key and wants an
embedded map (then it needs a dev/EAS build, not Expo Go).

## Push notifications

Not enabled. Notifications are in-app only. Adding push needs: Expo push /
FCM project (owner Firebase account + `google-services.json`), APNs key for
iOS, `expo-notifications`, a device-token registration endpoint on the
backend, and an EAS/dev build (push does not work in Expo Go on Android).

## Building an APK/AAB (owner step)

No EAS account/credentials were available in this environment, so no APK was
built. Owner steps:

```bash
cd mobile
npm install -g eas-cli
eas login                 # owner's Expo account
eas init                  # links project, writes extra.eas.projectId
# set the API URL for the build, e.g. in eas.json env or:
EXPO_PUBLIC_API_BASE_URL=https://api.civicalert.site eas build --platform android --profile preview
```

`eas.json` ships `preview` (APK, internal) and `production` (AAB) profiles.
Play Store release additionally needs a Google Play developer account,
signing via EAS credentials, store listing, privacy policy URL and data
safety form. iOS needs an Apple developer account.

## Verified / unverified

Verified locally 2026-12-25: `npm install` (552 packages), typecheck clean,
unit tests 8/8, `expo export --platform android` (3.1 MB Hermes bundle),
and an API smoke test against a throwaway local backend (health, categories,
stats, public list, report create with mobile fields, track ok/wrong-secret
403, postcode 503 fail-closed, register/login/me/my-reports/notifications,
OTP 503, contact 201).

Unverified: on-device behaviour (GPS, camera, secure store, permissions),
Expo Go rendering, EAS build, push, store submission.
