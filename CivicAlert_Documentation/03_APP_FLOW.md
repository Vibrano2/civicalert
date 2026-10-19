# CivicAlert App Flow and User Journeys

> **Status:** Updated planning specification, 18 October 2026. This documentation describes a proposed Phase 1 MVP, not a claim that features, NIPOST APIs, agency integrations, or live usage have been completed.
> **Product:** CivicAlert | **Website:** https://civicalert.site | **Market:** Nigeria | **Phase 1:** Environmental incident reporting and accountable follow-up.

## 1. Information architecture
```text
/                      Landing page
/how-it-works          Workflow and expectations
/report                Environmental incident form
/reports/:publicId     Sanitized public case and status timeline
/track                 Tracking via reference / owner authentication
/issues                Public map and list (moderated data only)
/know-the-law          Cited, jurisdiction-specific awareness resources
/for-authorities       Pilot offer and capabilities, no implied partnership
/pilot-request         Agency interest form
/privacy, /terms       Policies
/me/reports            Private reporter dashboard
/moderation/*          Protected CivicAlert internal console
/agency/*              Protected invited partner dashboard
```

## 2. Citizen reporting flow
```mermaid
flowchart TD
 A[Landing] --> B[Report environmental issue]
 B --> C[Choose Phase 1 issue type]
 C --> D[Choose GPS / manual map pin]
 D --> E{Postcode service available and approved?}
 E -- Yes --> F[Search / validate and confirm location]
 E -- No --> G[Continue with GPS; optional unverified postcode]
 F --> H[Describe issue and add photos]
 G --> H
 H --> I[Public-name choice and privacy notice]
 I --> J[Review and submit]
 J --> K[Submitted with tracking ID]
 K --> L[Moderator verification]
 L --> M[Follow status and actions]
 M --> N[Flag for follow-up if stalled]
```

## 3. Screen-by-screen specifications
| Screen | Essential elements | Empty/error case |
|---|---|---|
| Landing | Hero, Phase 1 categories, steps, timeline preview, potential agencies, pilot CTA, footer | No fabricated metrics, no fake partner badge |
| Report category | 5 environmental categories and Other | Category help text |
| Location | Consent-driven GPS, movable pin, optional postcode, formatted address, reliability label | Denied GPS → select map location manually |
| Evidence | Description, photo upload and guidance | No photos → optional with warning; oversized → informative rejection |
| Privacy/review | Public name toggle, safe map-pin notice, report summary, consent | Stop if required notices unacknowledged |
| Confirmation | Reference, submitted timestamp, track link | Network retry avoids duplicate |
| Report page | Moderation label, status timeline, public-safe media, provenance, follow-up request | Pending publication screen; not fake resolved |
| Agency pilot | Work queue, filters, report detail, verified actions | No agency identity without invitation |
| Know the Law | State selector, source, citation, review date, informational disclaimer | Missing source → omit claim |

## 4. Workflow semantics
- A `Submitted` badge means CivicAlert received the report, not a government agency.
- Moderators label potential authority/jurisdiction only after review.
- If official transfer occurs, show a **separate handoff event** with verified channel, timestamp and any acknowledgement; never misstate an internal queue as agency delivery.
- `Under Review` shows whether reviewer is CivicAlert or a pilot partner.
- `In Progress` only after an action has been recorded.
- `Resolved` requires evidence and is reopenable or challengeable.
- Follow-up flags create a visible internal request; escalation beyond CivicAlert requires an agreed procedure.

## 5. Reporter privacy decision
```text
[ ] Hide my name from public reports
Private contact details (if supplied) may still be available to authorized CivicAlert staff.
A hidden public name is not the same as fully anonymous reporting.
```
Allow anonymous report submission only if the product actually supports contactless submission; then explain limits of tracking, moderation and technical metadata.

## 6. Agency flow
Prospective officer → request pilot → verification and approval by CivicAlert → scoped onboarding → review queued case → acknowledge (if permitted) → provide recorded action/proof → update status → public-safe update. Agency data must remain scoped by jurisdiction and role.

## 7. Abuse and exceptional flows
- Similar report nearby → suggest existing case or accept new evidence.
- Sensitive image or accusation → hold for review and redact.
- Emergency risk → show local emergency-service advice and no implied instant dispatch.
- API unavailable → labeled unverified postcode or GPS-only path.
- No agency participation → show `Awaiting verified referral` or `CivicAlert review`, not an invented acknowledgement.
- False/malicious report → moderation outcome with appeal process.

## 8. Phase 2 placeholder
A noninteractive `Coming soon` row may mention potholes, roads, streetlights, water supply and other infrastructure. Keep these out of the active Phase 1 submission categories.

## 9. Approved landing and reporting flow (rev 18 October 2026)
```mermaid
flowchart TD
  A[Homepage] --> B[Report an Issue]
  A --> C[How It Works]
  A --> D[For Authorities]
  A --> E[Know the Law]
  B --> F[Choose Phase 1 category]
  F --> G[GPS or manual map pin]
  G --> H{Postcode lookup available?}
  H -->|Authorized API| I[Verify and confirm nearby address]
  H -->|No| J[Proceed with location; mark postcode unverified]
  I --> K[Photo, description, privacy selection]
  J --> K
  K --> L[Review and submit]
  L --> M[Receipt and reference]
  M --> N[Moderation and publication decision]
  N --> O[Public safe report timeline]
  O --> P[Flag for follow-up]
  D --> Q[Request pilot; verification before access]
```

## 10. Tracking timeline detail
`Submitted` (case received by CivicAlert) → `Under Review` (CivicAlert moderator or verified partner, actor identified) → `In Progress` (documented action) → `Resolved` (recorded outcome with evidence). Cases may be rejected, merged, reopened, or awaiting referral without silently advancing their state. On case detail show timestamp, acting organisation or staff role, public note, and visibility. Unconfirmed referral is never shown as agency acknowledgement.

## 11. Empty, failure and trust flows
- Postcode API down: explain outage, keep GPS/manual entry, no verified badge.
- Camera denied or offline: manual description and saved draft; clear retry with no double submission.
- Reporter selects **Hide my name from public reports**: preview hides display name but truthfully describes private data handling.
- No actual partner: moderator can review but never assign the status `Agency accepted` without evidence.
- Follow-up request: show `Flag received; CivicAlert will review` rather than a promised intervention.
- Public report includes a visible **Demo data** label in sample mode.
- Know the Law: browse location-specific sourced regulations, link source, clearly educational only.
- Footer: one legal-links group, true contact details, no nonfunctional app store links.
