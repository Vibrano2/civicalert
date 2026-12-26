# CivicAlert

Nigeria environmental incident reporting: illegal waste dumping, blocked
drainage, flooding, sewage/sanitation overflow, water pollution and other
environmental hazards. **See it. Report it. Track the action.**

## Current state: built locally, uncommitted, not deployed

Three parts, all wired to the same API contract:

| Part | Stack | Doc |
|---|---|---|
| Web | React 18 + Vite + TypeScript + Tailwind + Leaflet | this file |
| Backend | Django 5.2 + DRF (`backend/`, cPanel Python/Passenger) | `backend/README.md` |
| Mobile | Real React Native (Expo SDK 58, expo-router), not a wrapper | `mobile/README.md` |

Specifications live in `CivicAlert_Documentation/` (PRD, TRD, app flow,
backend schema, implementation plan, UI/UX brief). No agency partnership,
NIPOST verification or NDPR compliance is claimed anywhere in the product;
unconfigured integrations fail closed and say so.

**Canonical category slugs** (PRD section 4, five hazards + other; backend
`PHASE1_CATEGORIES` is the source of truth, web and mobile match it):
`illegal-dumping`, `blocked-drainage`, `flooding`, `sewage-overflow`,
`water-pollution`, `other-environmental`. The API rejects anything else
with `invalid_category`. (Slice 12 fixed web sending the legacy
`illegal-waste`/`sewage`; stored device reports with those slugs are
migrated on load.)

**Modes.** With `VITE_API_BASE_URL` set at web build time (and
`EXPO_PUBLIC_API_BASE_URL` for mobile) the clients use the live API:
report creation with one-time tracking secret, moderation/publication
gate, approved-only public projection, scoped agency queues,
follow-up/flagging, notifications, pilot/contact intake, method-labelled
statistics, staff pages (`/login`, `/moderation`, `/agency`, `/admin`,
`/notifications`). Without it the web runs the honest **device-only
demo**: reports stay in the reporter's browser (localStorage), are not
transmitted or published, and the public board shows seeded demo reports
labelled as demo data. If the API is configured but unreachable, reads
fall back to that labelled demo data and writes fail honestly.

## Run locally

```bash
# Backend (terminal 1)
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
DJANGO_DEBUG=1 .venv/bin/python manage.py migrate
DJANGO_DEBUG=1 .venv/bin/python manage.py seed_demo   # categories + labelled demo
DJANGO_DEBUG=1 .venv/bin/python manage.py runserver   # http://localhost:8000

# Web (terminal 2, repo root)
npm ci
VITE_API_BASE_URL=http://localhost:8000 npm run dev   # live mode
npm run dev                                           # demo mode

# Mobile (terminal 3)
cd mobile && npm install
EXPO_PUBLIC_API_BASE_URL=http://localhost:8000 npm start
```

## Verify

```bash
npm run lint && npm test && npm run build                    # web (demo build)
VITE_API_BASE_URL=https://api.civicalert.site npm run build  # web (API build)
cd backend && DJANGO_DEBUG=1 .venv/bin/python manage.py test core
cd backend && DJANGO_DEBUG=1 .venv/bin/python manage.py makemigrations --check --dry-run
cd mobile && npm run typecheck && npm test
cd mobile && npx expo export --platform android              # bundle check
```

Verified 2026-12-25 (slice 12): web lint clean, tests 68/68, demo + API
builds pass; backend tests 41/41, no missing migrations; mobile
typecheck clean, tests 8/8, Android export pass; plus a 31-check live
API smoke test against a throwaway database (register/login,
report+photo, moderation publish gate, public-projection privacy,
tracking wrong/correct secret, agency transitions, pilot/contact,
analytics, postcode 503, OTP 503). CI (`.github/workflows/ci.yml`) runs
frontend lint/test/build (both modes), backend migrate-check/tests and
mobile typecheck/tests on push/PR. **Pushing workflow files requires a
GitHub token with `workflow` scope.**

## Deploy ($0 path: existing cPanel hosting)

Nothing here needs a paid service: static frontend + cPanel Python app,
SQLite or Neon free-tier Postgres.

### 1. Backend (api subdomain, e.g. `api.civicalert.site`)

1. Upload `backend/` **outside `public_html`** (e.g. `~/civicalert-backend/`).
   Evidence files and the database must never sit in a web-served directory.
2. cPanel -> Setup Python App: application root = that directory, startup
   file `passenger_wsgi.py`, entry point `application`, Python 3.12+.
   Install `requirements.txt` into the app virtualenv.
3. Set environment variables in the cPanel UI from `backend/.env.example`
   (never commit real values). Boot is fail-closed: without
   `DJANGO_SECRET_KEY` + `DJANGO_ALLOWED_HOSTS` (debug off) it refuses
   to start. Key settings:
   - `PRIVATE_MEDIA_ROOT`: outside `public_html`, e.g.
     `/home/ACCOUNT/civicalert_private_media` (create it, writable by the app).
   - `CORS_ALLOWED_ORIGINS=https://civicalert.site,https://www.civicalert.site`
     (strict allowlist; unset in production = no browser origin allowed).
   - `CSRF_TRUSTED_ORIGINS=https://api.civicalert.site,https://civicalert.site`
   - `DATABASE_URL`: unset = SQLite file in the app directory (fine for a
     small pilot; back it up, see below). For Postgres use a Neon
     free-tier URL `postgres://USER:PASSWORD@HOST:5432/DBNAME`.
   - Email/NIPOST/WhatsApp/SMS vars: leave unset until configured; those
     features stay fail-closed (OTP/postcode 503, notifications skipped).
4. In the app virtualenv: `python manage.py migrate`, then
   `python manage.py seed_demo --categories-only`.
   **Warning:** plain `seed_demo` also creates labelled demo reports
   (`is_demo`, excluded from public lists/stats unless `?includeDemo=1`).
   Only run it in production if a labelled demo is wanted.
5. Create the first admin (prompts for the password; grants nationwide
   admin, audit-logged, idempotent):
   `python manage.py bootstrap_admin --email owner@example.ng`
   Then sign in on the web and enrol TOTP: staff endpoints require it
   while `REQUIRE_STAFF_2FA=1` (default). Grant moderator/agency roles
   through the admin API (scoped, no self-grants).
6. Restart the Python app, verify `https://api.civicalert.site/health/`
   and `/api/v1/categories/` (6 categories).
7. Only after HTTPS is verified live (including the proxy
   `X-Forwarded-Proto` header), enable hardening in steps:
   `SECURE_SSL_REDIRECT=1`, then `SECURE_HSTS_SECONDS=86400`, later
   `31536000` (+ `SECURE_HSTS_INCLUDE_SUBDOMAINS=1` when every subdomain
   is HTTPS). Enabling HSTS before HTTPS works can lock browsers out.

### 2. Frontend (main domain docroot)

1. Build with the API URL baked in:
   `VITE_API_BASE_URL=https://api.civicalert.site npm run build`
   (omit it only for a deliberate demo-only deployment).
2. Upload the **contents** of `dist/` to the domain docroot, including
   `.htaccess` (SPA fallback + security headers; it ships in `dist/`).
   If the API host differs from `api.civicalert.site`, update the CSP
   `connect-src` in `public/.htaccess` before building or API calls break.
   Keep file permissions readable (644 files / 755 directories).
3. Verify in a real browser: home stats load from the API, a deep link
   (e.g. `/public-reports`) refreshes without 404, report submission
   returns a tracking secret, and the report is **not** public until a
   moderator approves it (photo approval first).
4. Netlify/Vercel alternatives are included (`public/_redirects`,
   `vercel.json`) but carry no security headers; cPanel `.htaccess` is
   the supported path.

### 3. Mobile

Set `EXPO_PUBLIC_API_BASE_URL=https://api.civicalert.site` and build with
EAS using the owner's Expo account (`mobile/README.md` has the steps).
No APK/AAB exists yet; push notifications are not enabled.

### Operations notes

- **Cron:** none required. OTP/token expiry is checked at use time,
  notifications send synchronously (or are recorded skipped), and there
  is no scheduled job in the codebase. Add cPanel cron only for backups.
- **Backups:** back up three things together: the database (SQLite file,
  or Neon branch/export), `PRIVATE_MEDIA_ROOT`, and the environment
  values (secret key: losing it invalidates signed media URLs/OTP hashes).
  Test a restore before relying on it. Suggested: daily cPanel cron
  copying the SQLite file + media directory to a dated folder outside
  the docroot, pruned weekly; keep an off-host copy.
- **Retention:** no automated retention/deletion schedule is implemented
  and none is promised in the privacy copy. A retention schedule,
  data-subject request process and NDPR review are Gate 0 items below;
  until then, delete/redact manually through moderation tooling and
  record it in the audit trail (append-only; corrections are new events).

## Gate 0: owner must supply / decide before real users

- [ ] Hosting/domain: confirm `civicalert.site` + `api.` subdomain on the
      cPanel account, HTTPS certificates for both, docroot/app paths.
- [ ] First admin email (+ password set via `bootstrap_admin` prompt) and
      who holds moderator/agency roles; TOTP enrolment for each staff user.
- [ ] Database choice: SQLite on cPanel vs Neon free Postgres (`DATABASE_URL`).
- [ ] SMTP host/credentials + verified sender mailbox (e.g.
      `no-reply@civicalert.site` with SPF/DKIM/DMARC) to enable email OTP
      and notification email; confirm the support/contact mailbox exists
      and is monitored (pilot/contact inbox is in-app only until then).
- [ ] Agency pilot: which state/LGA, which organisation(s), named officers,
      and written confirmation before any "partner" wording is used
      (organisations default to `not_partnered`).
- [ ] Legal/NDPR review: privacy/terms, retention + deletion schedule,
      data-subject requests, safeguarding, legal-resource summaries.
- [ ] NIPOST: official access/credentials + documented lookup URL
      (until then postcode lookup is 503 and postcodes stay unverified).
- [ ] WhatsApp/SMS provider + credentials if those notification channels
      are wanted (currently recorded `skipped_unconfigured`).
- [ ] Mobile release: Expo/EAS account, Google Play developer account
      ($25) / Apple developer account, Firebase/FCM project +
      `google-services.json` + APNs key for push, store listing, privacy
      policy URL and data-safety form. Optional Google Maps API key if an
      embedded map is wanted (currently pins open in the device maps app).
- [ ] Decide whether production shows labelled demo reports
      (`seed_demo`) or categories only (`--categories-only`, recommended).
