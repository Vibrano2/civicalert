import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { PhoneMockup } from '../../components/common/PhoneMockup';
import { ArrowRight, ChevronDown, ShieldCheck, MapPin } from 'lucide-react';
import { publicMode } from '../../services/publicData';

export const HeroSection: React.FC = () => {
  const isLive = publicMode() === 'live';
  const scrollToHowItWorks = (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('how-it-works');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative overflow-hidden bg-white border-b border-slate-200">
      {/* Background Graphic with Lagos Hero Photograph and Strong White Gradient Fade */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Authentic Lagos photo on the right */}
        <div
          className="absolute inset-y-0 right-0 w-full lg:w-3/5 bg-cover bg-right bg-no-repeat opacity-40 lg:opacity-60"
          style={{ backgroundImage: `url('/assets/photos/hero-lagos.png')` }}
        />
        {/* Strong white fade behind text to ensure 100% WCAG AAA contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/30 lg:to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/60 via-transparent to-white" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Hero Copy */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Mission Tag / Eyebrow */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E8F5EC] border border-[#0B7A3E]/30 text-xs font-semibold text-[#0B7A3E]">
              <ShieldCheck className="w-4 h-4 text-[#0B7A3E]" />
              <span>Independent Nigerian Civic-Tech Platform</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0F2747] leading-[1.1]">
              See it. <br />
              <span className="text-[#0B7A3E]">Report it.</span> <br />
              Track the action.
            </h1>

            {/* Supporting Text */}
            <p className="text-lg sm:text-xl text-[#475569] leading-relaxed max-w-2xl font-normal">
              {isLive
                ? 'Spot an environmental problem in your community? Document it, pin the location, and submit it to CivicAlert for moderation review, then track its recorded status. Publication is never automatic and no agency is guaranteed to act.'
                : 'Spot an environmental problem in your community? This demonstration shows how CivicAlert reporting and tracking work. Reports entered here stay on your device and are not sent anywhere.'}
            </p>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link to="/report" className="w-full sm:w-auto">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto font-bold shadow-md hover:shadow-lg transition-shadow"
                  rightIcon={<ArrowRight className="w-5 h-5" />}
                >
                  Report an Issue
                </Button>
              </Link>

              <Button
                variant="outline"
                size="lg"
                onClick={scrollToHowItWorks}
                className="w-full sm:w-auto font-semibold border-slate-300 hover:border-[#0F2747]"
                rightIcon={<ChevronDown className="w-4 h-4" />}
              >
                See how it works
              </Button>
            </div>

            {/* Value Highlights */}
            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200/80 text-xs text-[#475569]">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0B7A3E] shrink-0" />
                <span>GPS pin & manual postcode (unverified)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0B7A3E] shrink-0" />
                <span>Public status timeline</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F6B800] shrink-0" />
                <span>Privacy-first reporting</span>
              </div>
            </div>
          </div>

          {/* Right Column: Phone Reporting Mockup */}
          {/* Constrained cleanly within hero bounds without overlapping adjacent sections */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <PhoneMockup />
          </div>
        </div>
      </div>
    </section>
  );
};
