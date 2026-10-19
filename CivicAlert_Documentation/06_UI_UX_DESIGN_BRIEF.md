# CivicAlert UI/UX Design Brief

> **Status:** Updated planning specification, 18 October 2026. This documentation describes a proposed Phase 1 MVP, not a claim that features, NIPOST APIs, agency integrations, or live usage have been completed.
> **Product:** CivicAlert | **Website:** https://civicalert.site | **Market:** Nigeria | **Phase 1:** Environmental incident reporting and accountable follow-up.

## 1. Design objective
A trustworthy Nigerian civic platform that explains its purpose immediately and shows citizens they can **see, report and track action** on environmental concerns. It must also give potential pilot agencies a credible, clearly non-official workflow preview.

## 2. Brand and visual system
- Name: CivicAlert. Hero: **See it. Report it. Track the action.**
- Tone: practical, credible, respectful, empowering, never implying guaranteed resolution.
- Palette (proposed): primary green `#0B7A3E`, navy `#0F2747`, light-green tint `#E8F5EC`, white `#FFFFFF`, body slate `#334155`; yellow is not a section background. Maintain WCAG AA contrast for text.
- Identity: clean **flat deep-green location pin containing a clearly legible checkmark**, no leaves/agriculture imagery, no gradients, no government insignia. Use the approved checkmark-in-pin identity, with "Civic" in navy and "Alert" in green; no agriculture leaves, gradients, or official insignia. Provide transparent PNG brand exports and retain clean SVG masters for implementation.
- Typeface: modern sans serif; large bold hero, minimum 16px typical body on mobile, generous line height.
- Icons: consistent Lucide-like line icons, distinct silhouettes per agency or use simple text cards.

## 3. Homepage hierarchy (desktop and mobile)
1. Slim header: logo, Home, How it Works, Report an Issue, For Authorities, Know the Law, About. A single persistent primary **Report an Issue** CTA.
2. Hero: headline, concise explanation, primary CTA and secondary **See how it works** anchor (unless real video exists). Light-to-white gradient on text side, authentic Nigeria scenery on right. Phone shows postcode **illustrative only**, GPS/matched address, photo, issue type, description, hide-public-name control; phone completely inside hero bounds.
3. **What you can report:** one consolidated image-card row: illegal dumping, blocked drains, flooding, sewage, water pollution; no repetitive category sections.
4. **How it works:** find location → document → record potential authority/referral → track action; ensure copy does not promise instant agency delivery.
5. **Accountability centerpiece:** public-safe `Demo data` case card and real status timeline; show date, who updated it, and **Flag for follow-up** if no progress.
6. **Potential receiving authorities:** text-only or distinct icons with disclosure: `Agency participation and any routing are subject to confirmation and partnership.` No official seals/logos without written permission.
7. **For Authorities:** dashboard preview, jurisdiction filters, event logging, scoped access, **Request a pilot** CTA. Screenshot clearly `Demo data`.
8. **Know the Law:** small teaser card to a real page. Do not show made-up exact fines. Cite official jurisdiction-specific resources and frame as information, not legal advice.
9. **Privacy:** concrete statement about public-name hiding, controlled contact visibility and how public locations are approximated. Link real policy.
10. Footer: logo, mission, product links, resources, authority contact/pilot link, legal links, contact, © 2026. Do not show download-store badges before actual app listings (or clearly mark unavailable).

## 4. Component states
- Buttons: default, hover, pressed, loading, disabled, error; action names reflect functionality.
- Search: empty, searching, verified postcode, not found, unavailable, manually entered/unverified.
- Map: GPS requested, denied, manual pin, coarse public map preview.
- Media: pending upload, accepted, rejected, redacted, loading.
- Status: four main milestone states plus clear rejected/duplicate states. No false progress animations.
- Cards: `Demo data` badge where relevant; potential-partner disclaimer nearby.

## 5. Mobile-first specifications
375px viewport target first, then tablet and desktop. No horizontal scroll, hero image behind safe fade, CTA accessible without hunting, minimum 44×44px tap targets, minimum 16px form text (avoid iOS zoom), sticky header only if nonintrusive. On mobile, stack hero copy before mockup, reduce mockup height and retain section boundaries. No overcrowded 5-column cards; use 1 or 2 columns based on screen width.

## 6. Privacy, accessibility and content rules
- `Hide my name from public reports` includes explanatory help text: not necessarily anonymous.
- Human-readable field labels, descriptive errors, focus outlines, reduced-motion support, meaningful alt text and color-independent status cues.
- Use authentic rights-cleared Nigerian photographs where possible, not invented evidence presented as real.
- Never show fabricated uptake, resolution rate, response time, agency endorsement, or guarantees.
- Never render a fake NIPOST verification state. Official format is to be matched against current NIPOST documentation before production; illustrative text must stay labeled.
- Phase 2 categories belong under **Coming soon**, not active Phase 1 reporting.

## 7. Figma/page deliverables
Desktop 1440px landing, tablet 768px, mobile 390px; report form and location selection; case detail with event timeline; public issues/map view; pilot dashboard; Know the Law; modal states; reusable components with interaction notes. Deliver export-ready SVG logo, semantic tokens and responsive spacing rules.

## 8. Visual QA checklist
[ ] Phone mockup remains inside hero.  
[ ] Hero text is readable over background.  
[ ] CTA scrolls or navigates correctly.  
[ ] All forms and legal/authority routes exist.  
[ ] Unique, meaningful agency icons or text cards.  
[ ] Timeline clearly states demo vs live case.  
[ ] Footer and mobile bottom area visible.  
[ ] Privacy language matches implemented controls.  
[ ] No Agro Nexus leaf logo or reused agriculture graphics.

## 9. Approved design tokens and components (18 October 2026)
| Token | Value | Use |
|---|---|---|
| `brand.primary` | `#0B7A3E` | CTAs, checkmark pin, statuses where appropriate |
| `brand.navy` | `#0F2747` | Main type and footer |
| `brand.tint` | `#E8F5EC` | **Only** recurring accent panel tint |
| `surface` | `#FFFFFF` | All other sections/cards |
| `text.body` | `#334155` | Accessible descriptions |
| `text.minor` | 14px minimum | Cards, captions and footer links |
| `form.body` | 16px minimum | Inputs and field labels |
| `touch.target` | 44 × 44px minimum | Buttons/icons |

Logo: green map pin with **checkmark** in its center, no leaf, exclamation mark or gradient. Bold rounded CivicAlert wordmark, `Civic` navy / `Alert` green, tagline **Cleaner Communities. Safer Nigeria.** Logo must be legible at 32px (icon) and on dark backgrounds (white version).

## 10. Exact homepage layout and responsive behavior
1. Header on aligned max-width container: logo, Home, How It Works, Report an Issue, For Authorities, Know the Law, About; one primary CTA.
2. Hero: large navy/green headline and body with generous left-side white fade; Lagos scene stays to the right; reduce phone ~10%, keep bounded inside hero; show sample location/GPS, image, category, description, `Hide my name` and illustrative postcode callout.
3. Issues: five equal-height photo cards in one `What you can report` section; remove all accidental X controls over photographs.
4. Four steps: same green numbered badges; prominent connectors; meaningful green icons; mobile stacks cards.
5. Tracking feature: **Demo data** case with legible timeline (Submitted / Under Review / In Progress / Resolved), timestamps, source and three affordances: reminder, **Flag for follow-up**, public updates.
6. Potential recipients: generic agency types with distinct icons or text cards and visible **Not affiliated / subject to verified partnerships** disclosure.
7. For Authorities: **full-width** readable dashboard crop focused on map and reports table; clear **Request a pilot** action.
8. Know the Law: concise teaser plus dedicated `/know-the-law` page; educational only, official sources required for any fine.
9. Trust: accurate `Hide my name from public reports` explanation and privacy link; avoid claiming full anonymity or guaranteed security.
10. Footer: single consistent grid; verified contact only, one set of Privacy/Terms, no App Store/Google Play badges until genuinely listed.

## 11. Designer handoff and acceptance
Produce 1440px, 768px, 390px screens; measure container alignments; use at least 14px accessible helper typography. Demonstrate 32px single-colour logo on light and navy backgrounds. Deliver hero mockup, report form, confirmation, public case, pilot dashboard, legal-awareness page, privacy state, and empty/error screens. Audit no overflow, no mockup overlap, no premature official partnership or live API claim, and no unverified metrics.
