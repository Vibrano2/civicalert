import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { ModeNotice, HoneypotField } from '../../components/common/ModeNotice';
import { api, apiErrorText } from '../../services/apiClient';
import { Turnstile } from '../../components/common/Turnstile';
import { publicMode } from '../../services/publicData';
import {
  Building2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Mail,
  Lock,
} from 'lucide-react';

export const PilotRequestPage: React.FC = () => {
  const [orgName, setOrgName] = useState('');
  const [agencyType, setAgencyType] = useState('waste_management');
  const [contactName, setContactName] = useState('');
  const [officialEmail, setOfficialEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [stateName, setStateName] = useState('Lagos');
  const [jurisdiction, setJurisdiction] = useState('');
  const [operationalNeeds, setOperationalNeeds] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);

  const isLive = publicMode() === 'live';
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionUnavailableNotice, setSubmissionUnavailableNotice] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmissionUnavailableNotice(null);
    setSuccessMessage(null);

    // Validation
    if (!orgName.trim() || !contactName.trim() || !officialEmail.trim() || !jurisdiction.trim()) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    if (!officialEmail.includes('@') || !officialEmail.includes('.')) {
      setErrorMessage('Please enter a valid official institutional email address.');
      return;
    }

    if (!agreeTerms) {
      setErrorMessage('Please accept the pilot demonstration and data verification terms.');
      return;
    }

    if (!isLive) {
      // Honest demo state: nothing is stored or transmitted.
      setSubmissionUnavailableNotice(
        'Submission unavailable: the CivicAlert API is not configured for this site, so this form cannot store or transmit your request. Nothing you entered was sent. To explore a pilot, please contact contact@civicalert.site directly (mailbox verification pending).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.pilotRequest({
        organizationName: orgName.trim(),
        organizationType: agencyType,
        contactName: contactName.trim(),
        contactEmail: officialEmail.trim(),
        contactPhone: phone.trim(),
        state: stateName,
        lga: jurisdiction.trim(),
        message: operationalNeeds.trim(),
        website: honeypot,
      });
      setSuccessMessage(result.message);
    } catch (err) {
      setErrorMessage(
        `${apiErrorText(err)} Your pilot request was not stored. Please try again or contact contact@civicalert.site.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Link
            to="/for-authorities"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F2747] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to For Authorities</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
              Institutional Partnership Intake
            </span>
            {!isLive && <DemoDataBadge />}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Request an Operational Agency Pilot
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            CivicAlert invites interested local government sanitation departments, state waste utilities, and environmental protection agencies to explore scoped pilots. Every request is reviewed and verified manually.
          </p>
          <div className="mt-4">
            {isLive ? (
              <ModeNotice variant="live">
                Submitting stores your request in the CivicAlert admin inbox for manual
                review. It does not create an account, grant agency access, or make your
                organisation a partner.
              </ModeNotice>
            ) : (
              <ModeNotice variant="demo">
                <strong>Demonstration only:</strong> the CivicAlert API is not configured
                for this site, so this form cannot store or transmit anything.
              </ModeNotice>
            )}
          </div>
        </div>

        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div role="status" className="bg-[#E8F5EC] border border-[#0B7A3E]/30 rounded-xl p-4 text-xs text-[#14532d] flex items-start gap-3">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0B7A3E] mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {submissionUnavailableNotice && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <strong className="block mb-1">Not submitted:</strong>
              {submissionUnavailableNotice}
            </div>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6"
        >
          {/* Section: Organization Details */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-[#0F2747] border-b border-slate-100 pb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0B7A3E]" />
              <span>Organisation & Agency Profile</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="pilot-org" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Official Organisation / Authority Name *
                </label>
                <input id="pilot-org"                   type="text"
                  required
                  placeholder="e.g. State Waste Management Authority"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="pilot-category" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Agency Category *
                </label>
                <select id="pilot-category"                   value={agencyType}
                  onChange={(e) => setAgencyType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                >
                  <option value="waste_management">Waste Management Authority</option>
                  <option value="environmental_protection">Environmental Protection Agency</option>
                  <option value="state_ministry">State Ministry of Environment</option>
                  <option value="local_council">Local Government Council (Sanitation)</option>
                  <option value="research_ngo">Academic / Environmental Research NGO</option>
                </select>
              </div>

              <div>
                <label htmlFor="pilot-state" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  State Headquarters *
                </label>
                <select id="pilot-state"                   value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                >
                  <option value="Lagos">Lagos State</option>
                  <option value="Abuja FCT">Abuja FCT</option>
                  <option value="Rivers">Rivers State</option>
                  <option value="Oyo">Oyo State</option>
                  <option value="Kano">Kano State</option>
                  <option value="Enugu">Enugu State</option>
                  <option value="Other">Other State</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pilot-jurisdiction" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Jurisdiction Scope / Target Pilot Area *
                </label>
                <input id="pilot-jurisdiction"                   type="text"
                  required
                  placeholder="e.g. Lagos Mainland LGA, Ikeja Municipal Zone, Port Harcourt City"
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>
            </div>
          </div>

          {/* Section: Official Contact Person */}
          <div className="space-y-4 pt-4">
            <h2 className="text-base font-bold text-[#0F2747] border-b border-slate-100 pb-2 flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0B7A3E]" />
              <span>Designated Contact Officer</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pilot-contact-name" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Contact Officer Name *
                </label>
                <input id="pilot-contact-name"                   type="text"
                  required
                  placeholder="e.g. Engr. Adewale Adeyemi"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="pilot-email" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Official Institutional Email *
                </label>
                <input id="pilot-email"                   type="email"
                  required
                  placeholder="e.g. a.adeyemi@agency.gov.ng"
                  value={officialEmail}
                  onChange={(e) => setOfficialEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="pilot-phone" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Official Phone / Extension
                </label>
                <input id="pilot-phone"                   type="tel"
                  placeholder="e.g. +234 802 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pilot-needs" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Operational Needs & Pilot Scope
                </label>
                <textarea id="pilot-needs"                   rows={3}
                  placeholder="Explain your agency's key operational challenges (e.g. tracking secondary drain desilting, monitoring market refuse clearance, coordinating contractor tippers)..."
                  value={operationalNeeds}
                  onChange={(e) => setOperationalNeeds(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E]"
                />
              </div>
            </div>
          </div>

          {/* Pilot Terms Checkbox */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#475569]">
              <input
                type="checkbox"
                required
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-[#0B7A3E] rounded border-slate-300 focus:ring-[#0B7A3E]"
              />
              <span>
                I confirm that I am an authorised representative of this organisation and understand that submission of this intake expresses interest in a pilot demonstration and does not constitute an active contractual agreement.
              </span>
            </label>
          </div>

          <HoneypotField value={honeypot} onChange={setHoneypot} />
          <Turnstile action="pilot-request" />
          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="font-bold shadow-md"
            >
              Submit Pilot Request
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
