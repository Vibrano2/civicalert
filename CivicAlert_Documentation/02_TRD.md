# CivicAlert Technical Requirements Document (TRD)

> **Status:** Updated planning specification, 18 October 2026. This documentation describes a proposed Phase 1 MVP, not a claim that features, NIPOST APIs, agency integrations, or live usage have been completed.
> **Product:** CivicAlert | **Website:** https://civicalert.site | **Market:** Nigeria | **Phase 1:** Environmental incident reporting and accountable follow-up.

## 1. Technical objective
Deliver a mobile-first, secure environmental-reporting MVP, maintain an auditable event history and isolate any official postcode integration behind a private service. **This is a proposed architecture**, not a description of deployed infrastructure.

## 2. Recommended stack
| Layer | Preferred choice | Notes |
|---|---|---|
| Web UI | React + Vite + TypeScript + Tailwind CSS + React Router | Responsive, accessible, SEO metadata; optional pre-rendered public pages |
| API | Node.js + TypeScript + Express or Fastify | Server-side validation, RBAC, service integrations |
| Persistence | PostgreSQL + PostGIS | Geospatial queries, durable transactions |
| Object storage | S3-compatible private bucket | Signed uploads, sanitized public variants |
| Maps | Leaflet + OpenStreetMap-compliant tiles | Respect tile provider policies and attribution |
| Jobs | Redis-backed queue or managed equivalent | Notifications, throttling, retry |
| Auth | Managed auth or secure email/phone verification | Explicitly no fake auth in production |
| Observability | Structured logs + health/metrics + error monitoring | No personal data in logs |

Use a simplified deployment for initial pilot if capacity demands, but preserve access controls and auditability.

## 3. Logical architecture
```mermaid
flowchart LR
 Citizen[Citizen web app] --> API[Authenticated API / Rate limiter]
 Agency[Agency pilot dashboard] --> API
 Moderator[Moderator console] --> API
 API --> DB[(PostgreSQL + PostGIS)]
 API --> Store[(Private object storage)]
 API --> Queue[Notification / moderation jobs]
 API --> Postcode[Secure NIPOST adapter - only when approved]
 API --> Audit[Append-only event log]
```

## 4. API design (illustrative, not NIPOST endpoints)
- `POST /api/v1/reports` create an incident, idempotency key supported.
- `GET /api/v1/reports/:publicId` sanitized public projection; unpublished records yield 404.
- `GET /api/v1/me/reports` reporter-owned list.
- `POST /api/v1/reports/:id/follow-up` request a follow-up with cooldown.
- `POST /api/v1/uploads/presign` signed private uploads after validation.
- `GET /api/v1/locations/search` internal endpoint for verified place search.
- `POST /api/v1/postcodes/validate` **planned server-side adapter** for real NIPOST integration after approval.
- `GET /api/v1/pilot/reports` agency-scoped queue; require verified pilot role.
- `POST /api/v1/admin/reports/:id/transition` append event and update projected state atomically.
- `POST /api/v1/pilots/requests` prospective partner intake.

Errors: standard `{code,message,requestId}` (never stack trace or credentials); pagination and bounded query sizes.

## 5. Official postcode adapter contract
The service must hold official keys in server environment/secret manager. Configure base URL, auth scheme, request path and mappings **only from current official developer documentation**. Never invent endpoint names or treat user-supplied postcode as verified.

Internally return `{input, normalizedCode, verificationStatus, locationDescription, position, confidence, provider, checkedAt}` with explicit nullability. Status examples: `verified`, `not_found`, `unavailable`, `not_checked`. If NIPOST service is unavailable, allow report submission with GPS and a clear `Postcode not verified` label, subject to programme/demo requirements. Respect API T&Cs and data retention restrictions.

## 6. Reporting state and event integrity
Transitions validated server-side, with actor identity, notes and evidence references; only approved roles set operational statuses. `In Progress` and `Resolved` require action/evidence, not a timer. Store full internal events; emit redacted public view.

## 7. Security and privacy requirements
- TLS; headers/CSP; strict CORS; CSRF protection where cookie sessions exist.
- Authenticate and authorize every private endpoint; apply least privilege and jurisdiction-based access for agencies.
- Rate limiting, CAPTCHA/abuse detection as needed, file size/MIME and malware checks, image processing/EXIF removal.
- Encrypt in transit and at rest, rotate secrets, signed URLs with short TTL.
- Minimize PII (private user contact, public aliases); retention/deletion/withdrawal controls according to reviewed policy.
- Public-map coordinate generalization for sensitive/private locations; no exposed victim identity.
- Data export and backup/restore tested; append-only event change log with integrity monitoring.

## 8. Non-functional requirements and test gates
| Dimension | Proposed MVP target | Verification |
|---|---|---|
| Availability | Define SLA with pilot; no guarantee before launch | Synthetic uptime checks |
| Performance | LCP < 2.5s on representative 4G handset (target) | Lighthouse + field testing |
| Accessibility | WCAG 2.2 AA as design target | Keyboard, contrast, screen readers |
| Reporting | Reliable under low bandwidth, retry-safe | Network throttling, duplicate submission tests |
| Storage | Backups with tested restore | Recovery drill |
| Security | No high-severity findings before pilot | Threat model, scans, manual testing |
| Privacy | Public payload excludes personal data | Automated redaction tests |

## 9. Environment and release management
Local → staging (fully labeled fixtures) → limited pilot → production. Migration scripts are versioned, deploys are reversible, tests gate CI. Feature flags isolate postcode adapter and agency routing. Secrets stay out of Git, browser bundles and videos.

## 10. Major risks
NIPOST authorization/coverage, inaccurate user GPS, malicious or defamatory content, agency nonparticipation, sensitive precise addresses, spam, messaging costs and moderation workload. Each requires an operational fallback, not a fictitious official integration.

## 11. Engineering acceptance checklist
Verified report flow, idempotent submission, permission boundaries, sanitized public timeline, visible acknowledgement provenance, refusal of invalid status transitions, upload hardening, graceful postcode outages, keyboard navigation and mobile QA.

## 12. API and integration contracts (refined)
**Canonical report creation:** `POST /v1/reports` (authenticated or privacy-reviewed guest mode); multipart media uses time-limited signed uploads; request includes `category`, `description`, `lat/lng` or manual location, optional `postcode`, `hidePublicName`, consent/version, and `Idempotency-Key`. Response returns immutable `publicId`, internal receipt token if eligible, moderation state, and next-step links. Never expose secret receipt token in public metadata.

**Postcode validation:** `POST /v1/locations/postcode/resolve` is a server-side adapter only. It checks allowed format from *current authorized NIPOST documentation*, then returns `{status: verified|not_found|unavailable|unverified, displayAddress?, normalizedCode?, source, checkedAt}`. A user must confirm suggested address; nearby hazard GPS and building postcode are stored separately. If credentials or permission are absent, disable the API path and render an explicitly illustrative demo. No invented external API endpoint names are specified here.

**Tracking:** `GET /v1/reports/:publicId` returns a safe redacted projection with sanitized status events; `POST /v1/reports/:publicId/follow-ups` enqueues a rate-limited, internally owned flag. Private reporter and agency routes require server-side authorization.

**Agency handoff:** maintain distinct fields for `suggested_org`, `verified_handoff`, `acknowledgement`, and `actual_action`. An internal moderator action never creates external acknowledgement.

## 13. Data provenance and honesty rules
- Store `event_source` (`system`, `civicalert_moderator`, `verified_agency`), `actor_label`, `occurred_at`, `verification_evidence_ref` and `visibility` per status event.
- Report states: `submitted`, `under_review`, `in_progress`, `resolved`, plus separately modeled `rejected`, `duplicate`, `reopened`; do not auto-advance by elapsed time.
- `in_progress` requires a documented activity, not merely a handoff attempt; `resolved` requires an outcome note/evidence and dispute/reopen workflow.
- Demo fixtures exist in nonproduction datasets and are tagged `is_demo`; demo content never appears as genuine public impact counts.
- Public coordinates are derived/generalized, rather than showing raw reporter pin locations.

## 14. Frontend and platform requirements
- Use shared design tokens: `#0B7A3E`, `#0F2747`, `#E8F5EC`; minimum 14px supporting text, 16px body/form inputs, visible focus and WCAG AA contrast.
- Show no unavailable App Store/Google Play badges; link real policies once.
- The hero preview uses labeled synthetic data, visually contains the phone, and never claims API verification without response evidence.
- Separately deploy a user-facing landing/reporting UI and restricted moderator/agency workflow; the schema below is proposed for later implementation and does not mean a backend is already live.
