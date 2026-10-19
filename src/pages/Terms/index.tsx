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
            Last updated: October 2026 • Governing use of the CivicAlert platform.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-[#475569] leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-[#102542]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using CivicAlert (the &quot;Platform&quot;), whether as a reporting citizen, community viewer, or participating public organisation, you agree to be bound by these Terms of Service. If you do not agree to these terms, do not access or use the platform.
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
                <strong>Not an Emergency Dispatch Service:</strong> The platform does not guarantee emergency response, immediate physical intervention, or statutory law enforcement dispatch. In acute emergencies, dial official national numbers (e.g. 112 or 767).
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
              <li>Attempting to compromise the platform infrastructure, reverse-engineer proprietary services, or flood the API with automated spam.</li>
              <li>Using the platform to harass neighbors, private tenants, or public servants.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542]">4. Content Licensing & Moderation Rights</h2>
            <p>
              By uploading photographs and descriptions, you grant CivicAlert a non-exclusive, royalty-free license to use, reproduce, and publicly display sanitized variants of such media for the purpose of environmental monitoring, civic advocacy, and institutional referral.
            </p>
            <p>
              CivicAlert reserves the sole discretion to reject, redact, merge duplicate, or remove reports that violate our safety policies or legal standards.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3 pt-6 border-t border-slate-100">
            <h2 className="text-xl font-bold text-[#102542]">5. Limitation of Liability</h2>
            <p>
              CivicAlert is provided on an &quot;as is&quot; and &quot;as available&quot; basis. CivicAlert and its volunteer operators shall not be liable for any direct, indirect, incidental, or consequential damages arising from delays in municipal remediation, third-party reliance on unverified reports, or technical interruptions.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
