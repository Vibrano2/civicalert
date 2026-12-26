import React from 'react';
import { Shield, Lock, EyeOff, MapPin, AlertTriangle, FileText, HardDrive } from 'lucide-react';
import { publicMode } from '../../services/publicData';

/**
 * Privacy copy (slice 10) describes the system as implemented: live API
 * behaviour when VITE_API_BASE_URL is configured, device-only demo
 * otherwise. No NDPR-compliance, agency-partner or NIPOST claim is made
 * without evidence; retention limits are stated as they are.
 */
export const PrivacyPage: React.FC = () => {
  const isLive = publicMode() === 'live';
  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F5EC] text-[#0B7A3E] text-xs font-bold uppercase tracking-wider mb-2">
            Policy & Governance
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Privacy Policy & Data Protection
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            {isLive
              ? 'This page describes how the live CivicAlert system handles your data, as implemented. It is not a claim of regulatory compliance.'
              : 'Demonstration build. This page describes what this demo actually does today, not a future production service.'}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong className="block font-bold">
              {isLive ? 'Live system, honest limits' : 'There is no backend connected to this site'}
            </strong>
            <p>
              {isLive
                ? 'Reports you submit are sent to CivicAlert and held unpublished until a moderator approves them. CivicAlert is independent: it is not a government agency, no agency partnership is claimed, and submitting a report does not send it to any authority or guarantee action. Do not use CivicAlert for a real emergency — call 112 or 767.'
                : 'This demonstration has no server connected to it, no database, and no accounts. A report you submit is stored only in your own browser on this device. It is not transmitted to CivicAlert or any agency, is not published, and will be lost if you clear your browser storage. Do not use this demo to report a real emergency — call 112 or 767.'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-[#475569] leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#0F2747] flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#0B7A3E]" />
              <span>1. Where Your Data Goes</span>
            </h2>
            {isLive ? (
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>Reports are stored in the CivicAlert database with status <em>submitted</em> and visibility <em>pending review</em>. They are not public and not sent to any agency on submission.</li>
                <li>Only a scoped moderator or admin can publish a report, and any photo must be explicitly approved separately — publishing never auto-approves photos. Moderators can redact the public title/description, coarsen or hide the public pin, reject, or merge duplicates, always with a recorded reason.</li>
                <li>Public pages and statistics only ever receive an approved public projection: grid-snapped location, state/LGA, approved photos via short-lived signed links, and public timeline events. Precise GPS, street detail, reporter contact, hidden names and tracking-secret hashes are never in that projection.</li>
                <li>Demonstration reports are segregated: they are excluded from the public board and statistics unless explicitly requested, and are always labelled demo.</li>
                <li>Pilot requests and contact messages are stored in an admin inbox for manual review. Submitting one never creates an account, grants access, or makes an organisation a partner.</li>
                <li>Map tiles are loaded from OpenStreetMap, so viewing a map reveals your IP address and the map area you view to that tile service, as with most websites.</li>
              </ul>
            ) : (
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>Reports, photos, and anything else you enter are saved in this browser&apos;s local storage, on this device only.</li>
                <li>Nothing is uploaded: no CivicAlert server receives reports from this site, no agency receives them, and no notifications can be sent.</li>
                <li>Reports you submit are not published on the public board. The public board shows only seeded demonstration reports.</li>
                <li>Anyone with access to this browser profile could inspect its local storage. Do not enter information here that you would not want stored on this device.</li>
                <li>Map tiles are loaded from OpenStreetMap, so viewing a map reveals your IP address and the map area you view to that tile service, as with most websites.</li>
              </ul>
            )}
          </section>

          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#0F2747] flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-[#0B7A3E]" />
              <span>2. Your Name, Contact Details and Tracking Secret</span>
            </h2>
            {isLive ? (
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>If you choose &quot;Hide my name&quot;, your name is not sent with the report. If you add a display name, it is stored privately and shown publicly only if the report is approved for publication.</li>
                <li>Contact details are stored privately with the report, never published, and visible only to scoped staff whose access is audit-logged. Hiding your name is not full anonymity: CivicAlert still receives your precise pin and any contact you add.</li>
                <li>Your tracking secret is shown once at submission. CivicAlert stores only its SHA-256 hash, verifies it server-side, and cannot recover or re-show it. Anyone with the reference and secret can view your private reporter view.</li>
                <li>Accounts use email and password (hashed by the framework) or an email one-time code when email delivery is configured. Sign-in tokens are stored server-side only as hashes, expire after 30 days, and can be revoked. Staff accounts additionally require an authenticator code (TOTP).</li>
                <li>Follow-up and flag abuse controls store a one-way hash of your account id or IP address to enforce one flag per report per day.</li>
              </ul>
            ) : (
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>If you choose &quot;Hide my name&quot;, your name is not stored with the report at all.</li>
                <li>If you add a display name or contact detail, it is stored only in this browser with your report. Contact details are never included in any public view.</li>
                <li>Because no backend is connected, contact details cannot be used to send you updates. They are recorded locally only if you choose to enter them.</li>
                <li>Your tracking secret is generated in your browser; only a SHA-256 hash of it is stored with the report. It is the only way to view your report in this demo and cannot be recovered if lost.</li>
              </ul>
            )}
          </section>

          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#0F2747] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#0B7A3E]" />
              <span>3. Location and Postcode</span>
            </h2>
            {isLive ? (
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>Your precise pin and street/area detail are stored privately for moderation and any verified, scoped follow-up. The public pin is snapped to an approximate 1.1 km grid; moderators can coarsen it further (about 11 km) or hide it entirely.</li>
                <li>Postcodes you type are stored unverified. Postcode lookup is fail-closed: unless a configured NIPOST provider itself returns &quot;verified&quot;, CivicAlert never claims a postcode is verified, and no NIPOST partnership is claimed.</li>
              </ul>
            ) : (
              <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
                <li>The precise pin and any street address you enter are stored only in this browser with your report.</li>
                <li>Public views never include precise coordinates or street addresses: public demonstration reports show only an approximate location snapped to a ~200-metre grid, plus the general area and state.</li>
                <li>Postcodes are illustrative and unverified; there is no NIPOST lookup in this demonstration.</li>
              </ul>
            )}
          </section>

          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#0F2747] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#0B7A3E]" />
              <span>4. Photos and Metadata</span>
            </h2>
            <p>
              Smartphone photos often contain EXIF metadata, including GPS location and camera
              serial numbers.{' '}
              {isLive
                ? 'Before upload, your photo is re-encoded in your browser to remove that metadata; the server checks the file type by its actual bytes, re-encodes it again from pixels, and never retains the original. Cleaned photos are stored outside the public web root and served only to the owner, scoped staff, the tracking-secret holder, or — for moderator-approved photos on published reports — through short-lived signed links. A report submitted without a photo has no photo attached; a sample image is never substituted.'
                : 'Before a photo is saved in this demonstration, it is re-encoded in your browser, which removes that embedded metadata; the original file is not kept. If a photo cannot be processed this way, it is refused rather than stored as-is. Photos are stored only on this device and are not published. A report submitted without a photo has no photo attached — a sample image is never substituted.'}
            </p>
          </section>

          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#0F2747] flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#0B7A3E]" />
              <span>5. Notifications, Audit and Honest Limits</span>
            </h2>
            {isLive ? (
              <p>
                Status changes, moderation decisions, assignments, flags and follow-ups create
                in-app notifications for signed-in reporters and scoped staff. Email is sent
                only when email delivery is configured; WhatsApp/SMS have no wired provider,
                and unconfigured channels are recorded as skipped, never claimed as sent.
                Internal assignment to an organisation is routing inside CivicAlert only — it
                is not verified agency delivery or acknowledgement. Staff views, transitions,
                role grants and media downloads are written to an append-only audit log.
                CivicAlert does not claim NDPR or other regulatory compliance: legal and
                data-protection review, and a published retention schedule, are still pending
                owner/legal work.
              </p>
            ) : (
              <p>
                To be explicit: this demonstration has no encrypted database, no API connected
                to this site, no moderator or agency accounts, no takedown process, and no
                reviewed data-protection compliance position. Earlier wording that suggested
                otherwise was wrong for this build and has been removed.
              </p>
            )}
          </section>

          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#0F2747] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#0B7A3E]" />
              <span>6. Retention and Removing Your Data</span>
            </h2>
            {isLive ? (
              <p>
                No automated retention or deletion schedule is implemented yet, and there is
                no self-service delete button: reports, events and audit records are kept
                while needed for moderation and accountability. To request correction,
                redaction or deletion of your report or account data, contact CivicAlert via
                the contact page or contact@civicalert.site (mailbox verification pending)
                with your report reference; requests are handled manually. Flagging a
                published report also sends it to moderators for review. This section will be
                updated when legal review sets a formal retention schedule — until then, no
                retention period is promised here.
              </p>
            ) : (
              <p>
                Because your demonstration reports live only in this browser, you can delete
                them at any time by clearing this site&apos;s storage in your browser
                settings. There is no server copy for CivicAlert to delete.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
