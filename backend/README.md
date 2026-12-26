# CivicAlert Backend (slices 1-9 + 12 hardening: core, auth/roles,
# moderation, agency, notifications, abuse prevention, NIPOST seam,
# pilot/contact, analytics, security headers/CORS/CSRF/HSTS config)

Django 5.2 + DRF API for CivicAlert. Status: **built locally, uncommitted,
not deployed.** The frontend is wired to this API when `VITE_API_BASE_URL`
is set (slice 10); without it, public pages run the labelled device-only
demo and nothing is transmitted.

> Stack note: the TRD (02) lists Node/Express + PostgreSQL/PostGIS as the
> *preferred* choice and explicitly allows a simplified pilot deployment.
> This backend uses Django+DRF (owner's $0 cPanel Python-app path, matching
> sibling projects) while preserving the TRD/schema-doc contracts: separate
> public projection, append-only events, jurisdiction scoping, `is_demo`
> segregation, gated NIPOST (`postcode_status` is always `not_checked` until
> the approved adapter lands — never claim verified). Coordinates are stored
> as lat/lng decimals (no PostGIS dependency); public pins are grid-snapped
> to 0.01 degrees (~1.1 km).

## Run locally

```bash
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
DJANGO_DEBUG=1 .venv/bin/python manage.py migrate
DJANGO_DEBUG=1 .venv/bin/python manage.py seed_demo   # categories + labelled demo
DJANGO_DEBUG=1 .venv/bin/python manage.py runserver
DJANGO_DEBUG=1 .venv/bin/python manage.py test core   # 63 tests
```

SQLite is the dev default. Set `DATABASE_URL=postgres://...` for Postgres
(Neon free tier fits the $0 path).

## Production (cPanel, $0 path)

1. cPanel -> Setup Python App: application root = `backend/`, startup file
   `passenger_wsgi.py`, entry point `application`. Install `requirements.txt`
   into the app virtualenv.
2. Set env vars in the cPanel UI from `.env.example`. Boot is **fail-closed**:
   without `DJANGO_SECRET_KEY` + `DJANGO_ALLOWED_HOSTS` (and `DJANGO_DEBUG`
   off) the app refuses to start.
3. `PRIVATE_MEDIA_ROOT` must be **outside `public_html`**; evidence files are
   never web-served directly.
4. Run `migrate`, then `seed_demo --categories-only` (skip demo rows in
   production unless a labelled demo is wanted).
5. Create the first admin with
   `python manage.py bootstrap_admin --email owner@example.ng`
   (password prompted interactively, nationwide admin granted,
   audit-logged, idempotent; then enrol TOTP on first sign-in).
   Further roles go through the admin API (scoped, audit-logged, no
   self-grants). `createsuperuser` alone does not grant any staff role.
6. Email OTP stays **503 fail-closed** until `EMAIL_HOST` +
   `DEFAULT_FROM_EMAIL` (+ credentials) are set.

## Auth model

- Email + password registration (enumeration-safe response; sign in next).
- Email OTP (`verify`/`login` purposes): hashed codes, 10-minute expiry,
  5 attempts, 60-second cooldown, enumeration-safe responses, 503 when SMTP
  is unconfigured.
- Opaque bearer tokens (`Authorization: Bearer <token>`) for web + mobile:
  only SHA-256 hashes stored, 30-day expiry, per-token logout/revocation and
  logout-all. Chosen over JWT for simple revocation.
- Roles: `reporter`, `moderator`, `agency_officer`, `admin`. Staff grants are
  scoped by state/LGA + category set (empty state = nationwide, empty
  categories = all in scope). Scoped staff cannot read/act outside scope;
  scoped admins grant only inside their scope and cannot grant `admin`;
  nobody changes their own roles. Grants/revocations are audit-logged.
- TOTP 2FA for staff: enroll/verify/disable; with `REQUIRE_STAFF_2FA=1`
  (default) staff endpoints require a TOTP-verified token, and staff with an
  enrolled device must present a code at login.

## Report lifecycle / privacy invariants

- Create (guest or signed-in, `Idempotency-Key` supported) ->
  `status=submitted`, `visibility=pending_review`, **unpublished**. Response
  contains the tracking secret **once**; only its SHA-256 hash is stored.
- Public list/detail return **approved reports only**, via
  `core/projections.public_projection`: grid-snapped location, approved media
  via short-lived signed URLs, public events. Never precise GPS, address,
  contact, hidden name, reporter identity or secret hash. Demo reports are
  excluded unless `?includeDemo=1`, always labelled `isDemo`.
- Tracking: `POST /reports/{publicId}/track/` verifies the secret server-side
  (constant-time compare); wrong secret = 403.
- Media: magic-byte sniffing (JPEG/PNG/WebP), 5 MB cap, Pillow re-encode
  strips EXIF/metadata, originals never retained, files under
  `PRIVATE_MEDIA_ROOT`, download only for owner/scoped staff/tracking-secret
  holder or via signed token (approved media on approved reports).
- Status transitions follow the PRD graph, are append-only `StatusEvent`s
  with actor/source/reason, and update the report atomically.
  `in_progress` requires a documented activity note; `resolved` requires an
  outcome note or evidence. Only moderator/admin can publish/unpublish;
  agency officers act inside their jurisdiction/category scope.
- `AuditLog` is append-only (role grants, transitions, staff views, media
  downloads, auth events).

## API endpoints (`/api/v1/`)

| Method | Path | Access |
|---|---|---|
| GET | `health/` (also `/health/`) | public |
| GET | `categories/` | public |
| POST | `reports/` | guest or reporter; multipart `photos` optional |
| POST | `reports/{publicId}/track/` | tracking secret |
| POST | `reports/{publicId}/media/` | owner / scoped staff / `X-Tracking-Secret` |
| GET | `public/reports/` (`?category&state&includeDemo&page&pageSize`) | public, approved only |
| GET | `public/reports/{publicId}/` | public, approved only |
| GET | `me/reports/` | reporter |
| GET | `media/{id}/download/` (`?token=` signed) | authorized or signed |
| GET | `staff/reports/` (`?visibility&status`) | scoped staff + 2FA |
| GET | `staff/reports/{publicId}/` | scoped staff + 2FA |
| POST | `staff/reports/{publicId}/transition/` | scoped staff + 2FA |
| GET/POST | `admin/role-assignments/` | admin (scoped rules apply) |
| DELETE | `admin/role-assignments/{id}/` | admin (own grants or nationwide) |
| POST | `auth/register/` `auth/login/` `auth/logout/` `auth/logout-all/` | public / token |
| GET | `auth/me/` | token |
| POST | `auth/otp/request/` `auth/otp/verify/` | public (503 unconfigured) |
| POST | `auth/totp/enroll/` `auth/totp/verify/` `auth/totp/disable/` | token |
| GET | `staff/moderation/queue/` (`?visibility&status&flagged`) | moderator/admin scoped |
| GET | `staff/moderation/reports/{id}/` | moderator/admin scoped (private fields) |
| POST | `staff/moderation/reports/{id}/redact/` | title/description/location precision/name; reason required |
| POST | `staff/moderation/reports/{id}/media/{mediaId}/` | explicit photo approve/reject; reason required |
| POST | `staff/moderation/reports/{id}/approve/` | publish gate: 409 while any photo is pending |
| POST | `staff/moderation/reports/{id}/reject/` `merge/` `assign/` | reason required, audit-logged |
| GET | `staff/moderation/reports/{id}/duplicate-hints/` | same category/grid cell/30d hints only |
| GET/POST | `staff/organizations/` | list staff; create admin (never auto-partnered) |
| GET | `staff/moderation/flags/` + POST `flags/{id}/review/` | public flag queue, dismiss/action+hide |
| GET | `agency/reports/` `agency/reports/{id}/` | assigned to officer/org only, in scope |
| POST | `agency/reports/{id}/transition/` | under_review/in_progress/resolved/closed_unverified, reason + optional evidence photo; no publish/moderate, no self-resolve |
| GET | `agency/follow-ups/` `staff/follow-ups/` + POST `staff/follow-ups/{id}/handle/` | follow-up queues |
| POST | `reports/{id}/follow-up/` | 1/report/identity-or-IP/24h (DB + throttle); unpublished needs owner/secret |
| GET | `me/notifications/` + POST `{id}/read/` `read-all/` | in-app notifications |
| POST | `public/reports/{id}/flag/` | rate-limited public flagging -> moderation queue |
| POST | `postcodes/lookup/` | NIPOST adapter; 503 unavailable without credentials, never fake verified |
| POST | `pilots/requests/` `contact/` | rate-limited intake; never provisions access/roles |
| GET | `admin/inbox/` + POST `admin/inbox/{kind}/{id}/` | admin inbox list/read/responded/closed |
| GET | `admin/analytics/` `admin/audit/` | admin (scoped); real counts, demo excluded |
| GET | `public/stats/` | approved non-demo counts with method label |
| POST | `client-errors/` | throttled, size-capped, PII-scrubbed, logs only |
| GET/POST | `unsubscribe/{token}/` | GET confirms only; POST one-click suppresses marketing email |

Errors: `{code, message, requestId}`. Rate limits: anon 120/h, user 600/h,
auth/OTP 20/h, report create 30/h, track 30/h, follow-up 10/h, flag 10/h,
pilot/contact 5/h, postcode 30/h. Report create also rejects honeypot
fields, >4000-char descriptions and >3 links.

Notifications: status changes, moderation decisions, assignments, flags and
follow-ups create in-app notifications for the reporter/scoped staff.
Email is sent only when SMTP is configured; WhatsApp/SMS have no wired
provider. Unconfigured channels are recorded `skipped_unconfigured`, never
claimed sent. Internal assignment is routing only, never verified agency
delivery/acknowledgement.

## Web UI

Staff pages live in the React app: `/login` (with staff TOTP enrollment),
`/moderation`, `/agency`, `/admin` (inbox/analytics/audit), `/notifications`,
role-gated in the header. Public pages are wired too (slice 10): report
wizard submit with photo upload and one-time tracking secret, server-verified
tracking + follow-up, approved-only public board/details with flagging,
method-labelled home statistics with demo segregation, pilot/contact intake
with honeypot, register + email-OTP UI and `/my-reports`. All use
`VITE_API_BASE_URL`; unset means the honest device-only demo (labelled,
nothing transmitted), and an unreachable API falls back to labelled demo
data for reads while writes fail honestly. The mobile app (slice 11, `mobile/`) is a real React Native app on the
same API; legal resources remain frontend content. Slice 12 aligned web
category slugs to the canonical six above and hardened config:
security headers on every API response (CSP `default-src 'none'`,
frame denial, nosniff, referrer/permissions policy), env-driven CORS
allowlist (no wildcard; localhost defaults in DEBUG only),
`CSRF_TRUSTED_ORIGINS`, secure/HttpOnly/SameSite cookie flags in
production, env-gated `SECURE_SSL_REDIRECT`/HSTS (enable only after
HTTPS is verified), and upload ceilings (`MAX_UPLOAD_BYTES`,
`MAX_PHOTOS_PER_REPORT`, `DATA_UPLOAD_*`). See `.env.example` for the
complete variable list and the root README for deploy/backup/Gate 0.

## Owner inputs needed before deploy

SMTP host/credentials + verified sender mailbox; `DATABASE_URL` (Neon)
or accept SQLite; first admin email; pilot state/LGA + agency
confirmation; legal/NDPR review incl. retention; NIPOST access
(separate gate); hosting/domain + HTTPS. Full checklist: root README
Gate 0.

## Launch-checklist seams (backend)

- **Login lockout**: failed password attempts counted per email+IP in the
  Django cache (`LOGIN_LOCKOUT_MAX_ATTEMPTS`=5,
  `LOGIN_LOCKOUT_WINDOW_SECONDS`=900); success clears; every failure returns
  the same generic error; failures are audit-logged without password/raw
  email/IP. LocMem cache is per-process — use a shared cache backend for a
  strict global count on multi-process hosting.
- **Turnstile**: set `TURNSTILE_SECRET_KEY` (site key in the client) to
  fail-closed verify register, login, OTP request, report create, pilot,
  contact and flag (`turnstileToken` / `cf-turnstile-response`). Unset =
  no-op.
- **Logging/Sentry**: all log records pass a PII-scrubbing filter
  (emails/phones/tokens/secrets/precise coordinates). Sentry is optional:
  set `SENTRY_DSN` and `pip install sentry-sdk` in the app virtualenv
  (not in `requirements.txt`); `send_default_pii=False`, tracing defaults
  to 0. Browser/mobile errors can POST to `client-errors/` (throttled,
  8 KB cap, scrubbed, logs only). API responses carry
  `X-Robots-Tag: noindex, nofollow`.
- **Marketing consent**: register accepts opt-in `marketingEmailConsent` /
  `phoneConsent` (unchecked = no consent) plus sanitized
  utm_*/landing/referrer `attribution`. `notifications.send_marketing_email`
  refuses without consent, for suppressed addresses, or while email /
  `PUBLIC_API_BASE_URL` is unconfigured, and sends RFC 8058 one-click
  `List-Unsubscribe` headers. Transactional report notifications are not
  marketing and are never consent-gated.
- **Encrypted backups**: `BACKUP_PASSPHRASE=... python manage.py
  backup_data [--include-media]` (SQLite backup API, or `pg_dump` when
  `DATABASE_URL` is Postgres; AES-256-CBC/PBKDF2 via openssl, SHA-256
  manifest inside, `BACKUP_RETENTION_DAYS` pruning) and
  `restore_data <file> [--force] [--target-db PATH] [--restore-media]`.
  Both refuse without the passphrase env var; restore verifies the manifest
  and refuses overwrite without `--force`. Test restores to a scratch
  `--target-db` regularly; keep passphrase and backups apart.
- **Passenger**: `passenger_wsgi.py` builds the Django WSGI app directly
  (never imports itself / the cPanel selector loader — recursion) and
  defensively discovers venv site-packages via `VIRTUAL_ENV` or
  `~/virtualenv/<app>/*/lib/python*/site-packages`.
