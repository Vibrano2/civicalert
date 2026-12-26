import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, EyeOff, MapPin, Lock, ArrowRight, AlertTriangle } from 'lucide-react';
import { publicMode } from '../../services/publicData';

export const PrivacySection: React.FC = () => {
  const isLive = publicMode() === 'live';
  return (
    <section className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F5EC] text-[#0B7A3E] text-xs font-bold uppercase tracking-wider mb-3">
            Data Ethics & Privacy
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Your Report. Your Privacy.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#475569]">
            Civic reporting should never put citizens at personal risk. We design our collection and publication models around strict data minimisation and safety.
          </p>
        </div>

        {/* 4 Concrete Privacy Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Pillar 1 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center mb-4">
                <EyeOff className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#0F2747] text-base mb-2">
                Public Name Hiding
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                By default, you can withhold your identity from community boards. Your name will never appear on public incident pages.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 font-medium">
              Enabled by default during submission.
            </div>
          </div>

          {/* Pillar 2 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#0F2747] text-base mb-2">
                Not Full Anonymity
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {isLive
                  ? 'Hiding your public name is not equivalent to anonymous whistleblowing. CivicAlert receives your precise pin and any contact you add for moderation; scoped staff can see those private fields.'
                  : 'Hiding your public name is not equivalent to anonymous whistleblowing. In this demonstration anything you enter stays in your own browser and is not transmitted anywhere.'}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 font-medium">
              We never make false claims of total anonymity.
            </div>
          </div>

          {/* Pillar 3 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center mb-4">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#0F2747] text-base mb-2">
                Coarse Location Snapping
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {isLive
                  ? 'Public incident markers are snapped to an approximate 1.1 km grid, and moderators can coarsen or hide a pin. Precise coordinates are never displayed on public maps.'
                  : 'Public demonstration markers are generalized to a fixed ~200-metre grid. Precise residential coordinates are never displayed on public maps.'}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 font-medium">
              Prevents home targeting and property exposure.
            </div>
          </div>

          {/* Pillar 4 */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center mb-4">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-[#0F2747] text-base mb-2">
                Redacted Public Projections
              </h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                {isLive
                  ? 'Reports are published only after moderator approval, through a public projection that never includes reporter contact, precise coordinates, street detail or hidden names. Photos are re-encoded in the browser and again on the server to remove EXIF metadata, stored privately, and published only if explicitly approved.'
                  : "In this demonstration, reports are stored only on the reporter's device and are not published. Public views never include reporter contact details or precise coordinates, and uploaded photos are re-encoded in the browser to remove embedded EXIF metadata before they are saved."}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 font-medium">
              {isLive
                ? 'Enforced by the API public projection, not just this page.'
                : 'Demo-state wording for this device-only build.'}
            </div>
          </div>
        </div>

        {/* Read Full Policy CTA */}
        <div className="mt-12 text-center">
          <Link
            to="/privacy"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0B7A3E] hover:text-[#095F31] transition-colors"
          >
            <span>{isLive ? 'Read the privacy policy' : 'Read how this demonstration handles data'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};
