# CivicAlert Implementation Plan

> **Status:** Updated planning specification, 18 October 2026. This documentation describes a proposed Phase 1 MVP, not a claim that features, NIPOST APIs, agency integrations, or live usage have been completed.
> **Product:** CivicAlert | **Website:** https://civicalert.site | **Market:** Nigeria | **Phase 1:** Environmental incident reporting and accountable follow-up.

## 1. Strategy
Build a truthful, judge-ready **environmental-reporting** demonstration before scaling. Prioritize a completed, demonstrable citizen submission → moderation → safe status timeline → authorized follow-up, with clearly marked illustrative data. NIPOST integration is a gated dependency, not a mocked claim.

## 2. Milestones (relative sequencing, not commitments)
| Stage | Key work | Deliverable | Exit gate |
|---|---|---|---|
| 0. Baseline | Confirm scope, pilot geography, NIPOST official API access, privacy approach | Decisions and risk register | No unsupported partnership/integration claims |
| 1. UX foundation | Responsive landing, categories, design system, clickable prototype | Tested mobile layouts | Phone fits hero; forms accessible |
| 2. Report submission | Form, GPS/map, upload, validation, ID, consent | Working end-to-end test case | Repeat submission safe; no data leakage |
| 3. Accountability | Moderation, timeline, status transitions, follow-up flag | Case detail and queue | Status provenance visible |
| 4. Postcode adapter | Secure official API integration after onboarding | Verified search/lookup workflow | Real API trace in private demo; credentials hidden |
| 5. Agency pilot | Roles, assigned cases, pilot-request form | Restricted dashboard and partner onboarding | No agency status without actual partner |
| 6. Trust & legal | Public redaction, privacy, terms, Know the Law resources | Reviewed disclosure/legal content | Sources vetted; consent and visibility tested |
| 7. Release | E2E tests, security review, performance, deployment | Pilot-ready system | Release checklist signed |

## 3. Suggested backlog order
**P0:** responsive navigation/footer; active environmental categories; manual pin/GPS; uploads; reporter privacy choice; submission and confirmation; admin review; public-safe timeline; accurate demo labels; real privacy/terms pages.

**P1:** official postcode verification (once credentials approved); user tracking; follow-up flag; pilot intake and scoped agency dashboard; Know the Law educational content with sources.

**P2:** messaging preferences, duplicate detection, aggregated public map, analytics, further agency integrations.

**Later:** Phase 2 infrastructure categories, native app, broader integrations and audited response metrics.

## 4. Demonstration walkthrough (2 minutes, optional if video exists)
1. **0:00-0:15** Explain environmental reporting and unresolved follow-up.
2. **0:15-0:45** Citizen reports a blocked drain with GPS, optional validated postcode and photo.
3. **0:45-1:05** Show report ID, privacy toggle and safe public preview.
4. **1:05-1:30** Moderator opens queue and records an actual demonstration transition.
5. **1:30-1:50** Citizen views Submitted → Under Review → In Progress → Resolved timeline and flags case for follow-up.
6. **1:50-2:00** Invite an agency pilot, explain what is not yet integrated.

Label all synthetic incidents `Demo data`; never fake NIPOST verification, government receipt or real-world resolution. If no video exists, landing CTA should say **See how it works** and scroll to the guide.

## 5. Quality gates
- Desktop and small mobile layouts: no phone overlap; footer visible; readable labels and contrast.
- Form: keyboard and screen reader navigation, location corrections, upload previews, interrupted-connection recovery.
- Security: least-privilege agency views, API secrets server-side, upload scanning, precise location protection.
- Claims: no invented impact statistics, fake fines, official logos or implied partnership.
- Reliability: seeded demo dataset segregated from live case records; staging never appears as real cases.

## 6. Ownership suggestions
Product owner defines scope and partnerships; frontend builds the user journey; backend builds event/audit and secure adapter; designer owns accessibility and content; moderator/pilot coordinator handles routing protocols. One person may cover multiple roles, but sign-off responsibilities remain explicit.

## 7. External dependencies and blockers
- Official NIPOST developer account, approved API docs, relevant permissions.
- Any agency partnership evidence and approved communication channels.
- Hosting, domain and operational budgets.
- Legal/privacy review and report abuse handling.
- Access to rights-cleared authentic Nigerian location imagery.

## 8. Definition of done
A feature is done only if implemented, tested, accessible, documented, and truthfully represented on the website; mock data, wireframes and promised partnerships do not count as live functionality.

## 9. Updated release workstreams and acceptance criteria
| Order | Task | Observable pass/fail result |
|---|---|---|
| 1 | Brand + landing cleanup | Approved pin/check logo; palette `#0B7A3E`/`#0F2747`/`#E8F5EC`; consistent left grid; no app store badges until real listings |
| 2 | Hero responsive rebuild | Phone scaled down approximately 10%; bounded hero; calm photo/left white fade; no overlap at 320/375/390/768/1440px |
| 3 | Categories + accessibility | Five Phase 1 categories only; no photo remove-X artifacts; 14px minimum supplementary text; consistent green badges |
| 4 | Realistic report form | GPS/manual pin, optional postcode, address confirmation, photo, category, description and name-privacy control |
| 5 | Safe accountability | Recorded timeline, proper date/source, follow-up flag, demo labels; no invented agency update |
| 6 | Agencies and pilots | Conspicuous no-partnership notice; full-width readable map+table preview; pilot request form |
| 7 | Legal/privacy/footer | Know the Law page with vetted sources; clear privacy wording; single legal-links set; verified contact; no fictional download links |
| 8 | Server and NIPOST integration | Only after authorized docs/access; server-side adapter, error handling, evidence of successful live requests |
| 9 | Pilot readiness | Security, E2E, incident moderation, privacy and operations signoffs; no inflated stats |

## 10. Dependencies and staged delivery
**Track A: demonstrable web UI now.** Finish landing page and responsive report/review prototype using unambiguously synthetic content and nonfunctional claims disabled. Do not claim a live backend merely because a schema exists.

**Track B: production workflow after operational approvals.** Implement secure report storage, moderation and audit events, then authorized postcode integration. Invite real agency partners only after validation and agreements.

**Track C: measured pilot.** Choose a defined locality and agency contact; record actual submission counts, acknowledgement and outcomes with date ranges. Publish verified findings, not targets presented as results.

## 11. QA test matrix
- Desktop hero ends above next section; phone and `View all issue types` do not collide.
- Footer on iPhone viewport contains one Privacy and Terms pair and no garbled download column.
- Screen reader reads form errors and progress states; text remains readable at 200% zoom.
- NIPOST outage allows GPS-only report; postcode remains `unverified`.
- Public report hides reporter identity when toggled, redacts raw GPS and sensitive photos.
- Follow-up cannot masquerade as external escalation; agency status updates require verified scope.
- Demo incident labels persist on every page and public case link.
