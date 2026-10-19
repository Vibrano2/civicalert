import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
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

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionUnavailableNotice, setSubmissionUnavailableNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmissionUnavailableNotice(null);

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

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setSubmissionUnavailableNotice(
        'Submission Unavailable: Direct pilot transmission is not operational in this frontend demonstration build because an external backend or email delivery service is not configured. To explore an official institutional pilot or partnership, please contact contact@civicalert.site directly.'
      );
    }, 700);
  };

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Link
            to="/for-authorities"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#102542] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to For Authorities</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Institutional Partnership Intake
            </span>
            <DemoDataBadge />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
            Request an Operational Agency Pilot
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            CivicAlert invites interested local government sanitation departments, state waste utilities, and environmental protection agencies to explore scoped demonstration pilots.
          </p>
        </div>

        {errorMessage && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {submissionUnavailableNotice && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <strong className="block mb-1">Demonstration Notice:</strong>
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
            <h2 className="text-base font-bold text-[#102542] border-b border-slate-100 pb-2 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#087F5B]" />
              <span>Organisation & Agency Profile</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Official Organisation / Authority Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lagos State Waste Management Authority (LAWMA)"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Agency Category *
                </label>
                <select
                  value={agencyType}
                  onChange={(e) => setAgencyType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                >
                  <option value="waste_management">Waste Management Authority</option>
                  <option value="environmental_protection">Environmental Protection Agency</option>
                  <option value="state_ministry">State Ministry of Environment</option>
                  <option value="local_council">Local Government Council (Sanitation)</option>
                  <option value="research_ngo">Academic / Environmental Research NGO</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  State Headquarters *
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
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
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Jurisdiction Scope / Target Pilot Area *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lagos Mainland LGA, Ikeja Municipal Zone, Port Harcourt City"
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>
            </div>
          </div>

          {/* Section: Official Contact Person */}
          <div className="space-y-4 pt-4">
            <h2 className="text-base font-bold text-[#102542] border-b border-slate-100 pb-2 flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#087F5B]" />
              <span>Designated Contact Officer</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Contact Officer Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Engr. Adewale Adeyemi"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Official Institutional Email *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. a.adeyemi@agency.gov.ng"
                  value={officialEmail}
                  onChange={(e) => setOfficialEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Official Phone / Extension
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +234 802 000 0000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Operational Needs & Pilot Scope
                </label>
                <textarea
                  rows={3}
                  placeholder="Explain your agency's key operational challenges (e.g. tracking secondary drain desilting, monitoring market refuse clearance, coordinating contractor tippers)..."
                  value={operationalNeeds}
                  onChange={(e) => setOperationalNeeds(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B]"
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
                className="mt-0.5 w-4 h-4 text-[#087F5B] rounded border-slate-300 focus:ring-[#087F5B]"
              />
              <span>
                I confirm that I am an authorised representative of this organisation and understand that submission of this intake expresses interest in a pilot demonstration and does not constitute an active contractual agreement.
              </span>
            </label>
          </div>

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
