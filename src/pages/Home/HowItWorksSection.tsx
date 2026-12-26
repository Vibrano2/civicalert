import React from 'react';
import { Eye, Camera, Send, CheckCircle2, ShieldAlert } from 'lucide-react';
import { publicMode } from '../../services/publicData';

export const HowItWorksSection: React.FC = () => {
  const isLive = publicMode() === 'live';
  const steps = [
    {
      step: 1,
      title: 'Spot the problem',
      description:
        'Notice illegal dumping, clogged street gutters, standing floodwaters, sewage discharges, or canal contamination in your neighborhood.',
      icon: Eye,
      detail: 'Identify environmental hazards before they trigger disease outbreaks or severe transit gridlock.',
    },
    {
      step: 2,
      title: 'Capture evidence and location',
      description:
        'Snap a clear photograph and activate your browser GPS to record coordinates. Optionally enter your postal code or street address.',
      icon: Camera,
      detail: 'Visual evidence and accurate geographic positioning prevent vague or lost complaints.',
    },
    {
      step: 3,
      title: 'Submit your report',
      description:
        'Choose whether to hide your name on the public board, review your details, and submit to generate your private tracking reference.',
      icon: Send,
      detail: isLive
        ? 'Your report is held unpublished while a moderator reviews it (and any photo separately). You get a reference and a one-time tracking secret.'
        : 'In this demonstration your report is stored only in your browser. Nothing is transmitted to CivicAlert or any agency.',
    },
    {
      step: 4,
      title: 'Track updates and follow up',
      description:
        isLive
          ? 'Follow your incident through Submitted, Under Review, In Progress, and Resolved milestones as CivicAlert records them.'
          : 'In the live system you would follow your incident through Submitted, Under Review, In Progress, and Resolved milestones. Demonstration cases show this lifecycle illustratively.',
      icon: CheckCircle2,
      detail: isLive
        ? 'The "Flag for Follow-up" button sends an internal review flag to CivicAlert (one per report per day). It does not promise agency action.'
        : 'The "Flag for Follow-up" button records a marker in your browser only in this demonstration; it prompts no moderator review.',
    },
  ];

  return (
    <section id="how-it-works" className="py-16 lg:py-24 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F5EC] text-[#0B7A3E] text-xs font-bold uppercase tracking-wider mb-3">
            Simple 4-Step Process
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            How CivicAlert Works
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#475569]">
            A transparent workflow designed to bridge the gap between community environmental observations and accountable action.
          </p>
        </div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative bg-slate-50/70 rounded-2xl p-6 sm:p-7 border border-slate-200/90 flex flex-col justify-between hover:border-[#0B7A3E]/40 hover:bg-white hover:shadow-md transition-all group"
              >
                <div>
                  {/* Top Badge Row */}
                  <div className="flex items-center justify-between mb-6">
                    <span className="w-10 h-10 rounded-xl bg-[#0B7A3E] text-white flex items-center justify-center font-extrabold text-base shadow-sm">
                      {item.step}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-bold text-[#0F2747] mb-2.5">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed mb-4">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 text-xs text-slate-500 italic">
                  {item.detail}
                </div>
              </div>
            );
          })}
        </div>

        {/* Honest Disclosure Banner */}
        <div className="mt-12 bg-amber-50/80 border border-amber-200 rounded-xl p-4 sm:p-5 flex items-start gap-3.5 max-w-3xl mx-auto">
          <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 leading-relaxed">
            {isLive ? (
              <>
                <strong>Important Workflow Clarification:</strong> submitting sends your
                report to CivicAlert for moderation; it is not published automatically and
                is not sent to any agency on submission. It does not guarantee dispatch of
                public emergency crews or statutory agencies, and no agency partnership is
                claimed without a published agreement.
              </>
            ) : (
              <>
                <strong>Important Workflow Clarification:</strong> In this demonstration,
                submitting a report stores it only in your browser and nothing is
                transmitted. It does not guarantee or promise dispatch of public emergency
                crews or statutory agencies; no operational partnerships are established.
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
