import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, EyeOff, MapPin, AlertTriangle, FileText, CheckCircle2 } from 'lucide-react';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF7F1] text-[#087F5B] text-xs font-bold uppercase tracking-wider mb-2">
            Policy & Governance
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
            Privacy Policy & Data Protection
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Last updated: October 2026 • Compliant with Nigerian Data Protection Regulation (NDPR) principles.
          </p>
        </div>

        {/* Core Honesty Callout */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong className="block font-bold">Our Commitment to Realistic Privacy Claims</strong>
            <p>
              CivicAlert does not promise impossible or absolute cryptographic anonymity. We clearly distinguish between hiding your public display name and maintaining confidential private contact records. Read this policy to understand exactly how your geographic and personal data is handled.
            </p>
          </div>
        </div>

        {/* Policy Document Body */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-[#475569] leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-[#087F5B]" />
              <span>1. Public Name Hiding vs. Full Anonymity</span>
            </h2>
            <p>
              When reporting an incident, you have the option to check <strong>&quot;Hide my name from public reports&quot;</strong>. When selected:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Your name will never appear on the public incident board, public maps, or public status feeds.</li>
              <li>Public views display your submission with generic provenance such as &quot;Citizen Reporter (Name withheld)&quot;.</li>
              <li>
                <strong>Important:</strong> Hiding your name does not mean you are anonymous to CivicAlert. If you provide an optional contact email or telephone for status updates, it is stored privately in encrypted database records and is accessible only to vetted CivicAlert administrators for incident verification.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#087F5B]" />
              <span>2. Geographic Coordinates & Grid Snapping</span>
            </h2>
            <p>
              Exact GPS coordinates can identify private residences or individual compounds. To prevent personal targeting and protect resident safety:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Public Map Coarsening:</strong> Coordinates published on public community maps are automatically snapped to a fixed ~200-metre grid cell.
              </li>
              <li>
                <strong>Private Precise Location:</strong> Precise GPS coordinates are stored separately in restricted tables accessible only to vetted municipal officers who need exact positioning to dispatch desilting or refuse tippers.
              </li>
              <li>
                <strong>Deterministic Snapping:</strong> We do not add random jitter offsets on every page load; public coordinates are snapped once to a deterministic grid so map markers remain stable.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#087F5B]" />
              <span>3. Photographic Evidence & EXIF Scrubbing</span>
            </h2>
            <p>
              Digital photographs taken on smartphones frequently contain Exchangeable Image File Format (EXIF) metadata, including camera serial numbers and embedded GPS locations.
            </p>
            <p>
              Before any user-submitted image is published as a public variant, CivicAlert processes and re-encodes the image to strip all metadata, retaining only visual documentation of the hazard. Original uploads remain in private storage for inspection.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#087F5B]" />
              <span>4. Public Projections & Redaction Rules</span>
            </h2>
            <p>
              Our API architecture uses strictly separate database projections:
            </p>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
              <div>
                <strong className="text-[#102542]">Never Included in Public Payloads:</strong>
              </div>
              <p className="text-slate-600">
                Reporter database IDs, phone numbers, email addresses, precise residential latitude/longitude, internal moderation flags, and raw tracking secret tokens.
              </p>
            </div>
          </section>

          {/* Section 5 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#087F5B]" />
              <span>5. Takedown Requests & Appeal Process</span>
            </h2>
            <p>
              If a report mistakenly captures private property, identifiable vehicle license plates, or defamatory statements, affected parties may submit an expedited takedown notice by emailing{' '}
              <a href="mailto:contact@civicalert.site" className="text-[#087F5B] font-bold underline">
                contact@civicalert.site
              </a>{' '}
              with the reference ID and reason. CivicAlert moderators review and action takedown requests within 48 hours.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
