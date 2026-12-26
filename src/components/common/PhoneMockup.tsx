import React from 'react';
import { MapPin, Camera, CheckSquare, Shield, Crosshair } from 'lucide-react';
import { CivicAlertPinIcon } from './CivicAlertLogo';

export const PhoneMockup: React.FC = () => {
  return (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[360px] select-none">
      {/* Outer Phone Shell */}
      <div className="relative w-full max-w-[min(340px,calc(100vw-2rem))] mx-auto rounded-[40px] bg-[#0F2747] p-3 shadow-2xl ring-1 ring-slate-800 border-4 border-slate-700">
        {/* Dynamic Island / Speaker Notch */}
        <div className="absolute top-5 left-1/2 -translate-x-1/2 w-24 h-4 bg-slate-900 rounded-full z-20 flex items-center justify-center">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-800 mr-2" />
          <div className="w-1.5 h-1.5 rounded-full bg-slate-700" />
        </div>

        {/* Inner Screen */}
        <div className="rounded-[32px] bg-slate-50 overflow-hidden text-left border border-slate-200">
          {/* Top Status Bar */}
          <div className="bg-[#0F2747] text-white px-5 pt-7 pb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <CivicAlertPinIcon size={16} variant="white" />
              <span className="font-bold tracking-tight">CivicAlert Mobile</span>
            </div>
            <span className="text-xs bg-[#0B7A3E] text-white px-2 py-0.5 rounded-full font-medium">
              Demo Preview
            </span>
          </div>

          {/* Form Content */}
          <div className="p-4 space-y-3.5 text-xs text-[#475569]">
            {/* Step 1: Category */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-[#0F2747] text-xs uppercase tracking-wider">
                  1. Issue Category
                </span>
                <span className="text-xs text-[#0B7A3E] font-semibold">Phase 1</span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-[#0B7A3E] flex items-center justify-between">
                <span className="font-semibold text-[#0F2747]">Blocked Drainage</span>
                <span className="w-2 h-2 rounded-full bg-[#0B7A3E]"></span>
              </div>
            </div>

            {/* Step 2: Photo Evidence */}
            <div>
              <span className="font-bold text-[#0F2747] text-xs uppercase tracking-wider block mb-1">
                2. Evidence Photo
              </span>
              <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 h-24">
                <img
                  src="/assets/photos/phone-thumb-drainage.png"
                  alt="Drainage channel choked with plastics"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-1 right-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
                  <Camera className="w-2.5 h-2.5" />
                  <span>1 Photo Attached</span>
                </div>
              </div>
            </div>

            {/* Step 3: Location & Postcode */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-[#0F2747] text-xs uppercase tracking-wider">
                  3. Location & GPS
                </span>
                <span className="text-xs text-[#0B7A3E] flex items-center gap-0.5">
                  <Crosshair className="w-2.5 h-2.5" /> GPS Active
                </span>
              </div>
              <div className="bg-white p-2 rounded-lg border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1 text-xs text-[#0F2747] font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#0B7A3E] shrink-0" />
                  <span className="truncate">Akoka / Yaba, Lagos Mainland</span>
                </div>
                <div className="pt-1 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">Postcode: 100213</span>
                  <span className="text-xs bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded font-semibold">
                    Example postcode (illustrative)
                  </span>
                </div>
              </div>
            </div>

            {/* Step 4: Description */}
            <div>
              <span className="font-bold text-[#0F2747] text-xs uppercase tracking-wider block mb-1">
                4. Description
              </span>
              <div className="bg-white p-2 rounded-lg border border-slate-200 text-xs text-slate-600 line-clamp-2">
                Gutters filled with silt and single-use plastic bottles, causing water to pool on the road after rain.
              </div>
            </div>

            {/* Step 5: Privacy */}
            <div className="bg-[#E8F5EC] p-2 rounded-lg border border-[#0B7A3E]/30 flex items-start gap-1.5">
              <CheckSquare className="w-3.5 h-3.5 text-[#0B7A3E] shrink-0 mt-0.5" />
              <div className="text-xs leading-tight text-[#0B7A3E]">
                <strong className="block">Hide my name from public reports</strong>
                <span className="text-xs text-slate-600">
                  Public pin snapped to a coarse grid for privacy; precise pin never published.
                </span>
              </div>
            </div>

            {/* Action Button */}
            <div className="pt-1">
              <div className="w-full bg-[#0B7A3E] text-white py-2.5 rounded-lg text-center font-bold text-xs shadow-xs">
                Submit Report (Demo)
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Decorative Subtle Shadow */}
      <div className="absolute -bottom-4 inset-x-8 h-4 bg-black/20 blur-md rounded-full -z-10" />
    </div>
  );
};
