import React from 'react';
import { Shield, Lock, EyeOff, MapPin, AlertTriangle, FileText, HardDrive } from 'lucide-react';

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
            Demonstration build. This page describes what this demo actually does today, not a future production service.
          </p>
        </div>

        {/* Core Honesty Callout */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong className="block font-bold">There is no backend yet</strong>
            <p>
              This demonstration has no server, no database, and no accounts. A report you submit is stored only in your own browser on this device. It is not transmitted to CivicAlert or any agency, is not published, and will be lost if you clear your browser storage. Do not use this demo to report a real emergency — call 112 or 767.
            </p>
          </div>
        </div>

        {/* Policy Document Body */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-[#475569] leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#087F5B]" />
              <span>1. Where Your Data Goes in This Demonstration</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Reports, photos, and anything else you enter are saved in this browser&apos;s local storage, on this device only.</li>
              <li>Nothing is uploaded: there is no CivicAlert server receiving reports, no agency receives them, and no notifications can be sent.</li>
              <li>Reports you submit are not published on the public board. The public board shows only seeded demonstration reports.</li>
              <li>Anyone with access to this browser profile could inspect its local storage. Do not enter information here that you would not want stored on this device.</li>
              <li>Map tiles are loaded from OpenStreetMap, so viewing a map reveals your IP address and the map area you view to that tile service, as with most websites.</li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-[#087F5B]" />
              <span>2. Your Name and Contact Details</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>If you choose &quot;Hide my name&quot;, your name is not stored with the report at all.</li>
              <li>If you add a display name or contact detail, it is stored only in this browser with your report. Contact details are never included in any public view.</li>
              <li>Because there is no backend, contact details cannot be used to send you updates. They are recorded locally only if you choose to enter them.</li>
              <li>Your tracking secret is generated in your browser; only a SHA-256 hash of it is stored with the report. It is the only way to view your report in this demo and cannot be recovered if lost.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#087F5B]" />
              <span>3. Location</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>The precise pin and any street address you enter are stored only in this browser with your report.</li>
              <li>Public views never include precise coordinates or street addresses: public demonstration reports show only an approximate location snapped to a ~200-metre grid, plus the general area and state.</li>
              <li>Your report is not published, so its location is visible only to you, on this device, with your tracking secret.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#087F5B]" />
              <span>4. Photos and Metadata</span>
            </h2>
            <p>
              Smartphone photos often contain EXIF metadata, including GPS location and camera serial numbers. Before a photo is saved in this demonstration, it is re-encoded in your browser, which removes that embedded metadata; the original file is not kept. If a photo cannot be processed this way, it is refused rather than stored as-is. Photos are stored only on this device and are not published. A report submitted without a photo has no photo attached — a sample image is never substituted.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#087F5B]" />
              <span>5. What Does Not Exist Yet</span>
            </h2>
            <p>
              To be explicit: this demonstration has no encrypted database, no restricted tables, no API, no moderator or agency accounts, no takedown process, and no reviewed data-protection compliance position. Earlier wording that suggested otherwise was wrong for this build and has been removed. A production service would need a real backend with access controls, a moderation process, legal and data-protection review, and a published retention policy before real reports are accepted.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#087F5B]" />
              <span>6. Removing Your Demonstration Data</span>
            </h2>
            <p>
              Because your demonstration reports live only in this browser, you can delete them at any time by clearing this site&apos;s storage in your browser settings. There is no server copy for CivicAlert to delete.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
