import React from 'react';
import { POTENTIAL_AUTHORITIES, AUTHORITY_DISCLAIMER } from '../../data/authorities';
import { Building2, Truck, Landmark, Users, ShieldAlert, Check } from 'lucide-react';

const iconMap = {
  Building2,
  Truck,
  Landmark,
  Users,
};

export const AuthoritiesSection: React.FC = () => {
  return (
    <section id="authorities" className="py-16 lg:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold uppercase tracking-wider mb-3">
            Institutional Routing Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Which Authorities Are Typically Responsible
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#475569]">
            These are the kinds of authorities typically responsible for each hazard type. Listing them is illustrative only: none is claimed as a CivicAlert partner, and reports are not sent to them automatically. Internal routing inside CivicAlert is not verified agency delivery or acknowledgement.
          </p>
        </div>

        {/* 4 Distinct Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {POTENTIAL_AUTHORITIES.map((auth) => {
            const Icon = iconMap[auth.iconName];
            return (
              <div
                key={auth.id}
                className="bg-slate-50/70 rounded-2xl p-6 border border-slate-200 flex flex-col justify-between hover:border-[#0F2747] hover:bg-white hover:shadow-md transition-all group"
              >
                <div>
                  {/* Distinct Icon Container */}
                  <div className="w-12 h-12 rounded-xl bg-[#0F2747] text-white flex items-center justify-center mb-5 group-hover:bg-[#0B7A3E] transition-colors shadow-xs">
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-lg font-bold text-[#0F2747] mb-1">
                    {auth.name}
                  </h3>
                  <div className="text-xs font-semibold text-[#0B7A3E] mb-3">
                    {auth.typicalJurisdiction}
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed mb-4">
                    {auth.description}
                  </p>

                  <div className="space-y-2 pt-2 border-t border-slate-200/80">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                      Typical Scope:
                    </span>
                    {auth.responsibilities.slice(0, 3).map((resp, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-xs text-slate-600">
                        <Check className="w-3.5 h-3.5 text-[#0B7A3E] shrink-0 mt-0.5" />
                        <span>{resp}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-3 border-t border-slate-200/60 text-xs text-slate-400">
                  {auth.sampleOrgType}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mandatory Prominent Disclaimer Banner */}
        <div className="mt-12 bg-amber-50 border border-amber-200 rounded-xl p-5 max-w-4xl mx-auto flex items-start gap-3.5">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong>Mandatory Transparency Notice:</strong> {AUTHORITY_DISCLAIMER}
          </div>
        </div>
      </div>
    </section>
  );
};
