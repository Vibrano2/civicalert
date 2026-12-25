import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { CivicAlertPinIcon } from '../../components/common/CivicAlertLogo';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Eye,
  Target,
  Users,
  MapPin,
  ArrowRight,
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              About CivicAlert
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#102542] tracking-tight">
            Cleaner Communities. Safer Nigeria.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed">
            CivicAlert is an independent Nigerian civic-tech platform that helps citizens report environmental problems, identify affected locations, and track what happens after reporting.
          </p>
        </div>

        {/* What CivicAlert IS vs IS NOT (Crucial requirement from Section 1) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* What CivicAlert IS */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-[#087F5B] font-bold text-lg">
              <CheckCircle2 className="w-6 h-6" />
              <span>What CivicAlert Is</span>
            </div>
            <ul className="space-y-3 text-sm text-[#475569]">
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#087F5B] mt-0.5">•</span>
                <span>An independent civic technology initiative built to improve grassroots environmental reporting.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#087F5B] mt-0.5">•</span>
                <span>A transparent tracking tool that is designed to log incident progress from submission to resolution with recorded evidence. This demonstration has no backend, so reports stay on your device.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#087F5B] mt-0.5">•</span>
                <span>A platform that prioritizes privacy by snapping public incident markers to coarse ~200-metre grids.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-[#087F5B] mt-0.5">•</span>
                <span>A future integration bridge for municipal waste authorities seeking geolocated hazard data.</span>
              </li>
            </ul>
          </div>

          {/* What CivicAlert IS NOT */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-rose-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-lg">
              <XCircle className="w-6 h-6" />
              <span>What CivicAlert Is NOT</span>
            </div>
            <ul className="space-y-3 text-sm text-[#475569]">
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-600 mt-0.5">•</span>
                <span><strong>Not</strong> an official government agency or statutory department.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-600 mt-0.5">•</span>
                <span><strong>Not</strong> an emergency response service or replacement for emergency hotlines (112 / 767).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-600 mt-0.5">•</span>
                <span><strong>Not</strong> a government-endorsed application or official enforcement wing.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-600 mt-0.5">•</span>
                <span><strong>Not</strong> a replacement for the police, fire service, or public health dispatchers.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* 10 Core Product Objectives */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Foundational Roadmap
            </span>
            <h2 className="text-2xl font-extrabold text-[#102542]">Our 10 Core Product Objectives</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-[#475569] pt-2">
            {[
              '1. Make environmental reporting simple and accessible to every Nigerian resident.',
              '2. Help citizens document environmental hazards with structured data.',
              '3. Capture useful location and photographic evidence.',
              '4. Support postcode-assisted location identification through official adapters.',
              '5. Provide transparent report tracking with public audit timelines.',
              '6. Help identify potential responsible authorities based on jurisdiction.',
              '7. Allow citizens to flag reports requiring follow-up.',
              '8. Provide future agency-facing report management capabilities.',
              '9. Protect personal information through coarse grid snapping and redacted projections.',
              '10. Create a solid foundation for future operational municipal pilots.',
            ].map((obj, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 font-medium">
                {obj}
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="bg-[#102542] rounded-3xl p-8 sm:p-12 text-white text-center space-y-4">
          <CivicAlertPinIcon size={44} variant="white" className="mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-extrabold">Ready to report an environmental hazard?</h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Take photo evidence, pin the location, and help create cleaner, safer communities across Nigeria.
          </p>
          <div className="pt-2">
            <Link to="/report">
              <Button variant="primary" size="lg" className="font-bold">
                Report an Issue
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
