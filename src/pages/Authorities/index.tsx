import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Report } from '../../types';
import { reportService } from '../../services/reportService';
import { publicMode } from '../../services/publicData';
import { Lock, AlertCircle, Eye } from 'lucide-react';

/**
 * Illustrative authorities page (slice 10).
 *
 * The agency workflow itself lives behind sign-in at /agency for
 * verified, scoped officers; this public page stays a read-only
 * illustration using seeded demonstration data. It cannot change any
 * report, and no authority is claimed as a partner.
 */
export const AuthoritiesPage: React.FC = () => {
  const isLive = publicMode() === 'live';
  const [reports] = useState<Report[]>(reportService.getPublicReports());
  const [selectedReport, setSelectedReport] = useState<Report | undefined>(reports[0]);

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
                Agency Pilot Architecture
              </span>
              <DemoDataBadge />
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0F2747] tracking-tight">
              Civic Intelligence For Public Authorities
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed">
              CivicAlert organises citizen environmental documentation into structured, geocoded queues. Verified agency officers work only on reports assigned to them, inside their jurisdiction and category scope, after signing in. This public page is a read-only illustration using seeded demonstration data.
            </p>
          </div>

          <Link to="/pilot-request" className="shrink-0">
            <Button variant="primary" size="lg" className="font-bold shadow-md">
              Request a Pilot
            </Button>
          </Link>
        </div>

        {/* Honest demo-state notice */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex items-start gap-3.5">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-900 leading-relaxed">
            <strong className="block font-bold">Illustrative preview — no agency partnership is claimed</strong>
            <p>
              {isLive
                ? 'Agency access exists only for manually verified officers with scoped roles; submitting a pilot request never grants access or makes an organisation a partner. Nobody can review, assign, or change the status of any report on this public page, and internal routing is not verified agency delivery or acknowledgement.'
                : 'The CivicAlert API is not configured for this site, so there is no agency login here and no pilot partner connected to this demonstration. Nobody can review, assign, or change the status of any report here, and reports submitted in this demo are stored only on the reporter\'s own device and never reach any authority.'}
            </p>
          </div>
        </div>

        {/* Planned Security & Access Prerequisites */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#0B7A3E]" />
            <h2 className="text-xl font-bold text-[#0F2747]">
              Operational Security & Verification Controls
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {isLive
              ? 'These controls are implemented in the CivicAlert API and apply to every staff account. Accounts and roles are created only by CivicAlert admins after manual verification.'
              : 'These controls are implemented in the CivicAlert API for a verified pilot. They are not active in this device-only demonstration and no agency account can be created here.'}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h3 className="font-bold text-sm text-[#0F2747]">Mandatory MFA & Scoped Roles</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Staff sign in with email and password plus a time-based authenticator code (TOTP). Roles are scoped by state/LGA and category, and nobody can grant themselves access.
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h3 className="font-bold text-sm text-[#0F2747]">Strict Jurisdiction Scoping</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Officers only see reports assigned to them or their organisation, inside their authorised state/LGA and category scope. Staff views and transitions are audit-logged.
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#E8F5EC] text-[#0B7A3E] flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h3 className="font-bold text-sm text-[#0F2747]">Evidence-Backed Transitions</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Moving a report to In Progress requires a documented activity note, and Resolved requires an outcome note or evidence. Officers cannot publish reports or resolve their own submissions.
              </p>
            </div>
          </div>
        </div>

        {/* Read-only illustrative preview */}
        <div className="bg-[#0F2747] rounded-3xl p-6 sm:p-10 border border-slate-800 text-white shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
                Read-Only Illustrative Preview
              </span>
              <h2 className="text-2xl font-bold mt-1">How an Agency Queue Could Look</h2>
            </div>
            <DemoDataBadge />
          </div>

          <p className="text-xs sm:text-sm text-slate-300 flex items-start gap-2">
            <Eye className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              The incidents below are seeded demonstration data shown exactly as the public board shows them (grid-snapped location, no reporter contact). Selecting one only changes what you are viewing. Nothing here can update a status, add a note, or attach evidence.
            </span>
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Incident Selection List */}
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Illustrative Queue — Seeded Demo Reports ({reports.length})
              </span>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {reports.map((r) => {
                  const isSelected = r.id === selectedReport?.id;
                  return (
                    <button
                      type="button"
                      key={r.id}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedReport(r)}
                      className={`block w-full text-left p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#0B7A3E]/30 border-emerald-500'
                          : 'bg-slate-900 border-slate-800 hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs font-bold text-emerald-400">
                          {r.publicId}
                        </span>
                        <StatusBadge status={r.status} size="sm" />
                      </div>
                      <div className="text-xs font-semibold text-white line-clamp-1">{r.title}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {r.publicLocation.generalArea}, {r.publicLocation.state}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Read-only detail panel */}
            {selectedReport && (
              <div className="lg:col-span-7 bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 block font-mono">
                      {selectedReport.publicId}
                    </span>
                    <h3 className="text-base font-bold text-white">{selectedReport.title}</h3>
                  </div>
                  <StatusBadge status={selectedReport.status} size="md" />
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {selectedReport.description}
                </p>

                <div className="text-xs text-slate-400">
                  {selectedReport.publicLocation.generalArea}, {selectedReport.publicLocation.state} •
                  approximate public location only
                </div>

                {/* Seeded demo photo, labelled as such */}
                {selectedReport.media && selectedReport.media.length > 0 && (
                  <div className="relative rounded-lg overflow-hidden h-40 bg-slate-800 border border-slate-700">
                    <img
                      src={selectedReport.media[0].url}
                      alt={selectedReport.media[0].alt}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-0.5 rounded text-xs text-white">
                      Seeded demonstration photo
                    </div>
                  </div>
                )}

                {/* Recorded demo timeline, read-only */}
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                    Recorded Demonstration Timeline
                  </span>
                  {selectedReport.events.map((event) => (
                    <div
                      key={event.id}
                      className="bg-slate-800/60 border border-slate-700 rounded-lg p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-200">{event.actorLabel}</span>
                        <StatusBadge status={event.toStatus} size="sm" showIcon={false} />
                      </div>
                      <p className="text-slate-300 leading-relaxed">{event.publicNote}</p>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-slate-400 pt-1">
                  This preview is read-only demonstration data. Real status changes happen only through authenticated, scoped moderator or agency accounts.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Next Step CTA */}
        <div className="text-center space-y-4 max-w-xl mx-auto">
          <h2 className="text-2xl font-bold text-[#0F2747]">Interested in a local authority pilot?</h2>
          <p className="text-sm text-[#475569]">
            Registering interest helps scope a pilot; it does not create an account, grant agency access, or make your organisation a partner. Every request is reviewed and verified manually.
          </p>
          <div className="pt-2">
            <Link to="/pilot-request">
              <Button variant="primary" size="lg" className="font-bold">
                Submit Pilot Request
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
