# CivicAlert Product Requirements Document (PRD)

> **Status:** Updated planning specification, 18 October 2026. This documentation describes a proposed Phase 1 MVP, not a claim that features, NIPOST APIs, agency integrations, or live usage have been completed.
> **Product:** CivicAlert | **Website:** https://civicalert.site | **Market:** Nigeria | **Phase 1:** Environmental incident reporting and accountable follow-up.

## 1. Product vision
**See it. Report it. Track the action.** CivicAlert helps people identify and report environmental hazards and provides a transparent record of follow-up. It is a citizen-facing reporting platform and a potential workflow tool for public-service organisations, not an official emergency dispatch service.

## 2. Problem and opportunity
Residents struggle to describe precise locations, find the correct recipient, know whether reports were acknowledged, and establish whether an issue was resolved. Agencies may receive fragmented and unverifiable complaints without location context. The MVP combines GPS, optional digital postcode lookup, photos, structured categories and public status histories.

## 3. Users and jobs to be done
| Persona | Need | MVP benefit |
|---|---|---|
| Resident/reporter | Submit a hazard quickly and safely | GPS pin, category, photo, privacy choice, tracking ID |
| Public viewer | See local environmental reports and actual updates | Moderated public map and timeline |
| CivicAlert moderator | Screen abuse, deduplicate, route responsibly | Moderation and assignment queue |
| Pilot agency officer | View, triage and update reports if onboarded | Scoped dashboard and audit trail |
| Platform administrator | Manage roles, areas and disclosures | Access control, logging, configuration |

## 4. Scope
### Phase 1 in scope
- Illegal waste dumping; blocked drainage; flooding; sewage/sanitation overflow; water pollution; other environmental hazards.
- Mobile-first website, reporting form, location pin via browser geolocation or manual selection, image upload, tracking reference and status timeline.
- Optional postcode entry/search/verification **only after approved API access and a working integration**; clearly distinguish unverified manually entered values.
- Report privacy: separate reporter contact details from public report, optional **hide my name publicly**, safe publication review.
- Internal moderation, report deduplication hints, potential agency selection based on verified jurisdiction and issue taxonomy; manual referral until an agency accepts integration.
- Public sanitized report detail with updates, timestamps and evidence visibility controls.
- Follow-up flag/reminder mechanism managed by CivicAlert; no automatic escalation promise or response SLA unless agreed.
- Environmental law awareness with citations, dates, jurisdictions and educational disclaimer.
- Agency pilot request, restricted pilot dashboard, role-based operations, feedback.

### Out of scope for Phase 1
Potholes, roads, streetlights, water supply and non-environmental infrastructure (Phase 2); police dispatch, medical emergencies, emergency calls, guaranteed enforcement, online fines/payment, official agency impersonation, automatic penalty assessments, app-store availability, predictive impact claims.

## 5. Core functional requirements
| ID | Requirement | Priority | Acceptance criterion |
|---|---|---|---|
| FR-01 | Reporter creates incident with category, description and location | P0 | Valid incident produces unique report ID and Submitted state |
| FR-02 | GPS with manual map-pin override | P0 | User can correct location before submission; precision shown |
| FR-03 | Evidence upload with file restrictions | P0 | Reject unsupported or oversized files; remove image geolocation EXIF from public variants |
| FR-04 | Hide name on public reports | P0 | Name never appears on public view when option selected |
| FR-05 | Track own report | P0 | ID and optional authenticated ownership allow history view |
| FR-06 | Public redacted incident page | P0 | Only reviewed/safe content visible; personal data hidden |
| FR-07 | Internal triage queue | P0 | Moderators can review/flag/merge/assign with immutable events |
| FR-08 | Accurate status history | P0 | Every transition records actor, timestamp, reason |
| FR-09 | Agency scope and partnership disclosure | P0 | No report marked delivered to agency without verified delivery |
| FR-10 | Follow-up flag | P1 | User can request follow-up; no implied official escalation |
| FR-11 | Digital postcode integration | P1, competition-critical | Official API call and successful/failed validation visible in demo; use secured server proxy and real permitted credentials |
| FR-12 | Pilot agency dashboard | P1 | Invited pilot user only sees authorized jurisdictions/reports |
| FR-13 | Know the Law | P1 | Each statement includes jurisdiction, source URL, checked date and disclaimer |
| FR-14 | Abuse prevention | P0 | Rate limits, report flagging and moderation tools |

## 6. Status model and proof
`Submitted → Under Review → In Progress → Resolved`; also `Rejected`, `Duplicate`, `Closed - Unverified` as explicit terminal/exception statuses. **Submitted** means stored by CivicAlert; **Under Review** means reviewed by CivicAlert or a participating agency (show which); **In Progress** requires actual recorded activity; **Resolved** requires evidence and actor attribution. Never convert time passage alone into an agency-status change.

Each public update shows status, date, responsible party (where authorized), description, evidence if releasable and source of update. A pilot partner may dispute or reopen a resolution.

## 7. Primary user journey
Landing → Choose Report an Issue → select category → pin GPS or manual location → optional postcode search → confirm address and postcode reliability → add description/photos → choose public-name visibility → review consent → submit → receive reference → view safe public timeline → request follow-up if no progress.

## 8. Trust, privacy and safety
- No endorsement implied by government names/logos. Refer to **potential receiving authorities**, not current partners, until evidenced.
- Provide a private data-use notice before collecting GPS and photos. No exact residential coordinates publicly by default; generalise public map pins where risk exists.
- Hide-name-publicly is **not anonymity**: explain whether account, IP or contact metadata is retained.
- Include instructions for immediate danger: use official emergency services; do not promise CivicAlert dispatch.
- Do not expose API keys, full personal details, precise private-location data or identifying EXIF.
- Differentiate `Demo data` from real reports and label illustrative postcodes; confirm official postcode format/documentation during NIPOST onboarding.

## 9. Product principles and success measures
Principles: transparent status, explicit agency handoff, user-controlled visibility, truthful claims, mobile accessibility, usable low-bandwidth forms.

Pilot measures (targets, **not achieved figures**): report completion rate, median time to moderation, share with confirmed location, share routed to a verified partner, partner acknowledgement time, number of publicly documented outcomes, retention/withdrawal requests, false report incidence. Define baselines and targets after pilot scoping.

## 10. Dependencies and open decisions
1. Verify NIPOST developer eligibility, API names, request/response schemas, licensing, rate limits, precise postcode format and coverage.
2. Secure actual local-authority pilot agreement and confirm referral channel; otherwise allow internal-only routing labels.
3. Approve privacy policy, data retention schedule, Nigerian legal review and safeguarding rules.
4. Decide authenticated vs receipt-token-only tracking and whether public map should use fuzzed locations.
5. Define geographic pilot area and escalation/follow-up ownership.

## 11. Release gates
No launch until basic form tests, privacy controls, moderation, public-data redaction, security checks, legitimate contact details, and correct disclosure of demo/partner status pass. Postcode feature stays disabled or marked planned until official integration is verified.

## 12. Approved landing-page requirements (revision 18 October 2026)
| ID | Requirement | Acceptance check |
|---|---|---|
| LP-01 | Hero: **See it. Report it. Track the action.** plus a single primary **Report an Issue** CTA and secondary **See how it works** anchor | Secondary CTA scrolls to a real section; no fake video button |
| LP-02 | Hero photo has strong left white fade; phone stays fully within hero at desktop and mobile | No overlap with category row or `View all issue types` at 320–1440px |
| LP-03 | One Phase 1 category row only: illegal dumping, blocked drainage, flooding, sewage/sanitation, water pollution | All five lead to valid report categories; infrastructure remains Phase 2 |
| LP-04 | A truthful example phone form includes optional postcode, GPS/map adjustment, address confirmation, photo, issue type, description, public-name toggle | Example postcode is explicitly illustrative; no live NIPOST label without a validated API call |
| LP-05 | Public case panel includes **Demo data**, dated events, author/provenance, and an accessible timeline | No pre-filled "resolved" outcome presented as actual |
| LP-06 | Accountability controls: reminders, **Flag for follow-up**, public-safe updates | Follow-up means CivicAlert review only until partner escalation is contracted |
| LP-07 | Potential receiving authorities use generic category labels, with conspicuous non-partnership disclaimer | No crest, NIPOST badge, or organization logos |
| LP-08 | **For Authorities** full-width preview shows one readable map + table plus **Request a pilot** CTA | Pilot form works and does not provision access automatically |
| LP-09 | **Know the Law** opens a separate sourced education page | Never fabricate penalties; show jurisdiction, updated date, and non-legal-advice notice |
| LP-10 | Footer has exactly one privacy/terms pair; verified contact only; no store badge unless live | Mobile readability and wrapping checked |

## 13. Privacy and operational truth table
| Feature/claim | Allowed wording before verification | Evidence to unlock stronger wording |
|---|---|---|
| NIPOST API | "Postcode support planned" or "Illustrative example" | Successful authorized requests with auditable tests |
| Agency routing | "Potential receiving authorities" / "Proposed referral" | Named partner approval and verifiable handoff |
| Response | "Track updates recorded on CivicAlert" | Actual dated updates from identified source |
| Anonymous/privacy | "Hide my name from public reports" | Separate verified anonymous submission mode before using "anonymous" |
| Impact | "Our goal: cleaner communities and accountable follow-up" | Only measured pilot statistics with method and period |

## 14. MVP acceptance scenarios
1. Resident submits a blocked-drain report using GPS without a postcode; gets a private reference and confirmation.
2. Resident enters a postcode while API unavailable; no false `Verified` state appears and the flow degrades to GPS/manual pin.
3. Moderator redacts EXIF and personally identifiable information, publishes a safe case, records provenance.
4. Reporter flags an old unacknowledged case; an internal follow-up request appears without fabricating an external escalation.
5. Agency dashboard access remains unavailable to an unverified applicant; public visitors see only a preview.
6. Public page never exposes exact private coordinates, reporter contact, or unmoderated image metadata.
