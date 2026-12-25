import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, CheckCircle2, XCircle, FileText } from 'lucide-react';

export const TermsPage: React.FC = () => {
  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF7F1] text-[#087F5B] text-xs font-bold uppercase tracking-wider mb-2">
            Legal Terms
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
            Terms of Service
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Demonstration build • Governing use of this CivicAlert demonstration.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-[#475569] leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#102542]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using this CivicAlert demonstration (the &quot;Demo&quot;), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not access or use the Demo.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542]">2. Independent Civic-Tech Disclaimer</h2>
            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs text-amber-900 space-y-2">
              <p>
                <strong>Not a Government Agency:</strong> CivicAlert is an independent civic technology platform. It is not affiliated with, endorsed by, or operated as an agency of the Federal Government of Nigeria or any State or Local Government authority.
              </p>
              <p>
                <strong>Not an Emergency Dispatch Service:</strong> The Demo does not guarantee emergency response, immediate physical intervention, or statutory law enforcement dispatch. In acute emergencies, dial official national numbers (e.g. 112 or 767).
              </p>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542]">3. Reporting Standards & Prohibited Conduct</h2>
            <p>
              You agree to submit only truthful, factual documentation of environmental issues. The following conduct is strictly prohibited:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>Submitting fraudulent, staged, or deliberately deceptive hazard reports.</li>
              <li>Uploading content that contains hate speech, obscenity, or defamation against private individuals or business entities.</li>
              <li>Attempting to compromise the Demo or use it to impersonate a government agency or agency officer.</li>
              <li>Using the platform to harass neighbors, private tenants, or public servants.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542]">4. Demonstration Data & No Publication</h2>
            <p>
              This Demo has no backend. Reports, photographs, and descriptions you enter are stored only in your own browser on your device. They are not transmitted to CivicAlert or any agency, are not published, are not moderated, and will not be acted on. The public board shows seeded demonstration data only.
            </p>
            <p>
              You keep all rights in anything you enter. Clearing this site&apos;s storage in your browser deletes your demonstration reports; there is no server copy.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542]">5. Limitation of Liability</h2>
            <p>
              This Demo is provided on an &quot;as is&quot; and &quot;as available&quot; basis for evaluation only. CivicAlert and its operators shall not be liable for any direct, indirect, incidental, or consequential damages arising from reliance on demonstration data, loss of data stored in your browser, or technical interruptions.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
