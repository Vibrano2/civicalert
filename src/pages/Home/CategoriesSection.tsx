import React from 'react';
import { publicMode } from '../../services/publicData';
import { Link } from 'react-router-dom';
import { REPORT_CATEGORIES, PHASE_2_CATEGORIES } from '../../data/categories';
import { Button } from '../../components/common/Button';
import { ArrowRight, Trash2, Grid, CloudRain, AlertTriangle, Waves, Clock } from 'lucide-react';

const iconMap: { [key: string]: React.ElementType } = {
  Trash2,
  Grid,
  CloudRain,
  AlertTriangle,
  Waves,
};

export const CategoriesSection: React.FC = () => {
  return (
    <section id="categories" className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F5EC] text-[#0B7A3E] text-xs font-bold uppercase tracking-wider mb-3">
            Phase 1 Focus
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            What You Can Report
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#475569]">
            CivicAlert prioritises urgent community environmental hazards where citizen photo documentation and mapped locations can support civic accountability.
          </p>
        </div>

        {/* Phase 1 categories: five named hazards + other (PRD section 4) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {REPORT_CATEGORIES.map((category) => {
            const Icon = iconMap[category.iconName] || AlertTriangle;

            return (
              <div
                key={category.id}
                className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col group"
              >
                {/* Photo Thumbnail */}
                <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#E8F5EC]" aria-hidden="true" />
                  )}
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-xs p-2 rounded-xl shadow-xs text-[#0B7A3E]">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-[#0F2747] group-hover:text-[#0B7A3E] transition-colors">
                      {category.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569] leading-relaxed">
                      {category.shortDescription}
                    </p>
                  </div>

                  {/* Report CTA Link */}
                  <div className="pt-2">
                    <Link
                      to={`/report?category=${category.slug}`}
                      className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-lg bg-[#E8F5EC] text-[#0B7A3E] hover:bg-[#0B7A3E] hover:text-white font-semibold text-sm transition-colors group-hover:shadow-xs min-h-[44px]"
                    >
                      <span>Report {category.title}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Quick Informational Box for General Environmental Inquiries */}
          <div className="bg-[#0F2747] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between border border-slate-800">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0B7A3E] text-white text-xs font-bold uppercase tracking-wider mb-4">
                Community Guidance
              </div>
              <h3 className="text-xl font-bold">Unsure which category applies?</h3>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                If your environmental hazard overlaps multiple issues, submit it under the most prominent concern. {publicMode() === 'live' ? 'A moderator reviews every report before publication and can reclassify or merge duplicates.' : 'In this demonstration submissions stay on your device and are not moderated or published.'}
              </p>
            </div>
            <div className="pt-6">
              <Link to="/report">
                <Button variant="mint" size="md" className="w-full justify-center font-bold">
                  Start General Report
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Phase 2 Coming Soon Row */}
        <div className="mt-14 p-6 sm:p-8 rounded-2xl bg-white border border-dashed border-slate-300">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Phase 2 Expansion Roadmap</span>
              </div>
              <h4 className="text-lg font-bold text-[#0F2747] mt-1">
                Coming Soon: Non-Environmental Infrastructure Categories
              </h4>
            </div>
            <span className="text-xs text-slate-500 max-w-sm">
              Non-environmental municipal infrastructure will be unlocked after Phase 1 pilot verification.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PHASE_2_CATEGORIES.map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-left"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-400">Phase 2</span>
                  <span className="text-xs bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-semibold">
                    Planned
                  </span>
                </div>
                <h5 className="font-semibold text-sm text-slate-700">{item.title}</h5>
                <p className="text-xs text-slate-500 mt-1 leading-normal">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
