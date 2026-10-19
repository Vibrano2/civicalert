# CivicAlert Backend Schema

> **Status:** Updated planning specification, 18 October 2026. This documentation describes a proposed Phase 1 MVP, not a claim that features, NIPOST APIs, agency integrations, or live usage have been completed.
> **Product:** CivicAlert | **Website:** https://civicalert.site | **Market:** Nigeria | **Phase 1:** Environmental incident reporting and accountable follow-up.

## 1. Database strategy
Proposed PostgreSQL + PostGIS schema. Treat user identities, exact coordinates and unpublished evidence as private. Expose **separate public projections**, never direct table access. Exact column types and indexes should be finalised during implementation.

## 2. Main entities
| Table | Essential fields | Notes |
|---|---|---|
| `users` | `id`, `display_name`, `email`, `phone`, `created_at`, `deleted_at` | PII, encrypted/protected |
| `roles` / `user_roles` | `role`, `user_id`, `organization_id`, `region_scope` | least privilege |
| `organizations` | `id`, `name`, `type`, `partnership_status`, `jurisdiction`, `verified_at` | Never mark official without evidence |
| `reports` | `id`, `public_id`, `reporter_id?`, `category_id`, `description`, `precise_location`, `public_location`, `postcode_raw?`, `postcode_status`, `status`, `visibility`, `hide_public_name`, `created_at`, `updated_at` | source of truth for case projection |
| `report_categories` | `id`, `slug`, `label`, `phase`, `active` | enforce Phase 1 taxonomy |
| `report_media` | `id`, `report_id`, `private_key`, `public_variant_key?`, `moderation_status`, `created_at` | Never publicize originals |
| `report_events` | `id`, `report_id`, `event_type`, `from_status?`, `to_status?`, `actor_id?`, `actor_org_id?`, `notes_private?`, `notes_public?`, `evidence_id?`, `created_at` | append-only audit source |
| `report_assignments` | `id`, `report_id`, `organization_id?`, `routing_state`, `basis`, `verified_handoff_at?`, `acknowledged_at?` | distinguishes suggestion from actual delivery |
| `follow_up_requests` | `id`, `report_id`, `created_by?`, `reason`, `state`, `handled_by?`, `created_at` | not a guaranteed escalation |
| `postcode_lookups` | `id`, `report_id?`, `input_code`, `normalized_code?`, `verification_status`, `provider`, `checked_at`, `response_redacted` | honor NIPOST terms; avoid retaining forbidden data |
| `pilot_requests` | `id`, `org_name`, `contact_name`, `contact_email`, `region`, `status`, `created_at` | no automatic partner status |
| `legal_resources` | `id`, `jurisdiction`, `topic`, `title`, `source_url`, `verified_on`, `summary`, `published` | reviewed awareness content only |
| `moderation_flags` | `id`, `report_id`, `reason`, `outcome`, `created_at` | safety queue |
| `notifications` | `id`, `recipient_id?`, `channel`, `template`, `delivery_state`, `sent_at?` | no invented delivery claim |

## 3. Relationship outline
```mermaid
erDiagram
 USERS ||--o{ REPORTS : submits
 REPORT_CATEGORIES ||--o{ REPORTS : categorizes
 REPORTS ||--o{ REPORT_MEDIA : includes
 REPORTS ||--o{ REPORT_EVENTS : records
 REPORTS ||--o{ REPORT_ASSIGNMENTS : proposed_or_verified
 ORGANIZATIONS ||--o{ REPORT_ASSIGNMENTS : receives_if_verified
 REPORTS ||--o{ FOLLOW_UP_REQUESTS : has
 REPORTS ||--o{ POSTCODE_LOOKUPS : may_validate
 ORGANIZATIONS ||--o{ USER_ROLES : scopes
```

## 4. Example SQL skeleton (non-exhaustive)
```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE report_categories (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  phase SMALLINT NOT NULL CHECK (phase >= 1),
  active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TYPE report_status AS ENUM
  ('submitted','under_review','in_progress','resolved',
   'rejected','duplicate','closed_unverified');
CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id TEXT UNIQUE NOT NULL,
  reporter_id UUID NULL, -- FK added after users table is defined
  category_id BIGINT NOT NULL REFERENCES report_categories(id),
  description TEXT NOT NULL,
  precise_location GEOGRAPHY(POINT,4326) NOT NULL,
  public_location GEOGRAPHY(POINT,4326),
  postcode_raw TEXT,
  postcode_status TEXT NOT NULL DEFAULT 'not_checked'
    CHECK (postcode_status IN ('verified','not_found','unavailable','not_checked')),
  hide_public_name BOOLEAN NOT NULL DEFAULT TRUE,
  status report_status NOT NULL DEFAULT 'submitted',
  visibility TEXT NOT NULL DEFAULT 'pending_review',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX reports_precise_gix ON reports USING GIST (precise_location);
CREATE INDEX reports_public_gix ON reports USING GIST (public_location);
CREATE TABLE report_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id),
  event_type TEXT NOT NULL,
  from_status report_status,
  to_status report_status,
  actor_id UUID,
  public_note TEXT,
  private_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX report_events_report_idx ON report_events(report_id, created_at);
```
This is **illustrative DDL**, not a full migration. Create users/foreign keys, update triggers, RBAC, event immutability, data retention and migrations before production.

## 5. Authorized data projections
**Public:** public ID, coarse public coordinates, vetted description/images, category, status, vetted events, non-identifying agency acknowledgement only when verified.

**Reporter:** own accurate report, private messages, authorized evidence, follow-up history.

**Moderator:** verified access to precise location and necessary contact details with access audit.

**Pilot agency:** cases explicitly assigned and within scoped jurisdiction, minimum necessary PII.

## 6. Constraints and integrity checks
- Immutable events and legal transition graph enforced in service transaction.
- Unique public ID and unique idempotency keys; media tied to verified uploader.
- `acknowledged_at` requires verified organisation and actual acknowledgement evidence.
- Public projection must not use raw precise location or reporter contact fields.
- Schema evolution through reviewed, reversible migrations; backup, retention and deletion policy required.

## 7. Revision: audit-grade status, privacy and referrals
Additional proposed columns/entities (to be implemented via reviewed migrations):

| Entity | Additional fields | Constraint |
|---|---|---|
| `reports` | `is_demo BOOLEAN DEFAULT FALSE`, `location_source`, `address_confirmation_at`, `consent_version`, `public_name_hidden` | `is_demo` cases segregated from live analytics; private vs public location stored separately |
| `report_events` | `source_type`, `source_org_id`, `evidence_ref`, `visibility`, `verified_at`, `occurred_at` | no external organization attribution without proof; append only |
| `report_assignments` | `suggested_org_id`, `referral_state`, `handoff_channel`, `handoff_evidence_ref`, `ack_source` | distinguish suggested / queued / sent / delivered / acknowledged |
| `follow_up_requests` | `requested_by`, `flag_reason`, `review_due_at?`, `review_result`, `closed_at?` | a flag is internal until a verified partner workflow exists |
| `postcode_lookups` | `api_provider`, `provider_response_status`, `address_confirmed`, `license_policy_version` | avoid storing full provider response unless explicitly licensed |
| `legal_resources` | `title`, `jurisdiction`, `issuing_body`, `source_url`, `effective_date`, `reviewed_at`, `status` | do not publish invented fines or unattributed law |
| `pilot_requests` | `verification_status`, `reviewed_by`, `approved_org_id?` | no automatic agency permissions |

## 8. Reporting and audit constraints
1. API access must verify user role, organization jurisdiction and record visibility on every request.
2. Any public `report_view` strips contact fields, raw coordinates, private evidence and private notes; public map geometry is generalized.
3. Event timeline ordered by `occurred_at, id` with actor/source; status cannot jump into resolved without an outcome.
4. Use database constraints plus transactional service validation; write event + report state atomically.
5. `is_demo` data must be segregated in storage or strongly partitioned and excluded from operational metrics.
6. Implement consent-based retention, deletion/redaction policies and access audit logs after Nigerian privacy/legal review.

## 9. Entity relationships (conceptual)
```mermaid
erDiagram
  USERS ||--o{ REPORTS : submits
  REPORT_CATEGORIES ||--o{ REPORTS : categorizes
  REPORTS ||--o{ REPORT_MEDIA : contains
  REPORTS ||--o{ REPORT_EVENTS : records
  REPORTS ||--o{ REPORT_ASSIGNMENTS : refers
  ORGANIZATIONS ||--o{ REPORT_ASSIGNMENTS : proposed_recipient
  REPORTS ||--o{ FOLLOW_UP_REQUESTS : triggers
  REPORTS ||--o{ POSTCODE_LOOKUPS : validates
  ORGANIZATIONS ||--o{ PILOT_REQUESTS : may_request
```
