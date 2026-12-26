import React, { useState } from 'react';
import { LEGAL_RESOURCES, LEGAL_DISCLAIMER } from '../../data/legalResources';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import {
  Scale,
  BookOpen,
  ShieldAlert,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';

export const KnowTheLawPage: React.FC = () => {
  const [selectedJurisdiction, setSelectedJurisdiction] = useState<string>('all');

  const jurisdictions = ['all', 'Federal Republic of Nigeria', 'Lagos State', 'Rivers State'];

  const filteredResources = LEGAL_RESOURCES.filter((res) => {
    if (selectedJurisdiction !== 'all' && res.jurisdiction !== selectedJurisdiction) {
      return false;
    }
    return true;
  });

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Page Header */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
              Civic Education & Compliance
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0F2747] tracking-tight">
            Know The Law: Environmental Rights & Responsibilities
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed">
            Understanding Nigerian environmental protection frameworks helps citizens, community leaders, and commercial operators adhere to public health standards and report hazards responsibly.
          </p>
        </div>

        {/* Mandatory Educational Disclaimer Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-4">
          <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong className="block font-bold">Important Educational & Legal Disclaimer</strong>
            <p>{LEGAL_DISCLAIMER}</p>
          </div>
        </div>

        {/* Reporting vs Emergency Guidance Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#0B7A3E] font-bold text-base">
              <CheckCircle2 className="w-5 h-5" />
              <span>When to Use CivicAlert</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Use CivicAlert for <strong>non-emergency chronic environmental documentation</strong>: accumulated refuse heaps, uncleaned roadside gutters, recurrent seasonal puddling, industrial effluent leaks, or unattended sewage overflows where photographic and geographic evidence assists community tracking. Submitting a report to CivicAlert is not a statutory complaint to any agency and does not start any official enforcement process.
            </p>
          </div>

          <div className="space-y-3 border-t md:border-t-0 md:border-l border-slate-100 md:pl-6 pt-4 md:pt-0">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-base">
              <AlertTriangle className="w-5 h-5" />
              <span>Immediate Life-Safety Emergencies</span>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              CivicAlert is <strong>not</strong> an emergency dispatch service. In cases of severe flash floods threatening drowning, toxic chemical explosions, collapsed buildings, or active fires, contact statutory emergency responders immediately via national emergency numbers (e.g. 112 / 767 in Lagos, or local fire service).
            </p>
          </div>
        </div>

        {/* Statutory Resources Section */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[#0F2747]">
                Key Environmental Statutes & Regulations
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Educational summaries of legislation governing waste disposal, waterway protection, and public sanitation. Check the linked official sources; this is not legal advice.
              </p>
            </div>

            {/* Jurisdiction Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Jurisdiction:
              </span>
              <select
                aria-label="Filter by Jurisdiction"
                value={selectedJurisdiction}
                onChange={(e) => setSelectedJurisdiction(e.target.value)}
                className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-[#0F2747] font-semibold focus:ring-2 focus:ring-[#0B7A3E] min-h-[44px]"
              >
                <option value="all">All Jurisdictions</option>
                <option value="Federal Republic of Nigeria">Federal Laws</option>
                <option value="Lagos State">Lagos State</option>
                <option value="Rivers State">Rivers State</option>
              </select>
            </div>
          </div>

          <div className="space-y-6">
            {filteredResources.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs hover:border-slate-300 transition-all space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold bg-[#E8F5EC] text-[#0B7A3E] px-2.5 py-1 rounded-md">
                      {item.jurisdiction}
                    </span>
                    <span className="text-xs font-mono font-medium text-slate-500">
                      {item.citation}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">Source checked: {item.verifiedOn}</span>
                </div>

                <div>
                  <h3 className="text-xl font-bold text-[#0F2747]">{item.title}</h3>
                  <p className="text-sm text-[#475569] mt-2 leading-relaxed">{item.summary}</p>
                </div>

                {/* Citizen Rights & Duties */}
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2">
                  <span className="text-xs font-bold text-[#0F2747] uppercase tracking-wider block">
                    Citizen Responsibilities & Statutory Provisions:
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {item.citizenRightsAndDuties.map((duty, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0B7A3E] shrink-0 mt-0.5" />
                        <span>{duty}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div>
                    <span>Official Source: </span>
                    <strong className="text-slate-700">{item.officialSource}</strong>
                  </div>
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#0B7A3E] font-semibold hover:underline"
                  >
                    <span>Visit Official Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
