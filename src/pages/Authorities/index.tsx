import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Report } from '../../types';
import { reportService } from '../../services/reportService';
import { Lock, AlertCircle, Eye } from 'lucide-react';

/**
 * Read-only illustrative preview of a future agency view.
 *
 * There is no agency access, no authentication, and no backend in this
 * demonstration. This page cannot change any report's status, add
 * events, or attach evidence — it only displays the seeded public
 * demonstration reports exactly as the public board shows them.
 */
export const AuthoritiesPage: React.FC = () => {
  const [reports] = useState<Report[]>(reportService.getPublicReports());
  const [selectedReport, setSelectedReport] = useState<Report | undefined>(reports[0]);

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                Agency Pilot Architecture
              </span>
              <DemoDataBadge />
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#102542] tracking-tight">
              Civic Intelligence For Public Authorities
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#475569] leading-relaxed">
              CivicAlert is designed to organise citizen environmental documentation into structured, geocoded action queues for municipal service providers. That agency workflow is not built yet: this page is a read-only illustration using seeded demonstration data.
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
            <strong className="block font-bold">Illustrative preview only — no agency access exists</strong>
            <p>
              There is no backend, no agency login, and no pilot partner connected to this demonstration. Nobody can review, assign, or change the status of any report here, and reports submitted in this demo are stored only on the reporter&apos;s own device and never reach any authority.
            </p>
          </div>
        </div>

        {/* Planned Security & Access Prerequisites */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#087F5B]" />
            <h2 className="text-xl font-bold text-[#102542]">
              Planned Operational Security & Verification Controls
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            The controls below are specified in the CivicAlert Technical Requirements Document (TRD) for a future pilot. They are not implemented in this demonstration and no agency account can be created.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#EAF7F1] text-[#087F5B] flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h3 className="font-bold text-sm text-[#102542]">Mandatory MFA & RBAC (planned)</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                In a pilot, agency officers would authenticate via hardware or time-based Multi-Factor Authentication with least-privilege role scoping.
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#EAF7F1] text-[#087F5B] flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h3 className="font-bold text-sm text-[#102542]">Strict Jurisdiction Scoping (planned)</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                In a pilot, officers would only view unredacted incident records originating within their authorised state and local government boundary.
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#EAF7F1] text-[#087F5B] flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h3 className="font-bold text-sm text-[#102542]">Evidence-Backed Transitions (planned)</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                In a pilot, statuses could not advance without recorded action notes or attached photo proof of site remediation, recorded by an authenticated officer.
              </p>
            </div>
          </div>
        </div>

        {/* Read-only illustrative preview */}
        <div className="bg-[#102542] rounded-3xl p-6 sm:p-10 border border-slate-800 text-white shadow-xl space-y-6">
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
                    <div
                      key={r.id}
                      onClick={() => setSelectedReport(r)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-[#087F5B]/30 border-emerald-500'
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
                      <div className="text-[11px] text-slate-400 mt-1">
                        {r.publicLocation.generalArea}, {r.publicLocation.state}
                      </div>
                    </div>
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

                <div className="text-[11px] text-slate-400">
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
                    <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-0.5 rounded text-[10px] text-white">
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

                <p className="text-[11px] text-slate-400 pt-1">
                  This preview is read-only. Real status changes would require an authenticated moderator or agency account on a backend that does not exist yet.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Next Step CTA */}
        <div className="text-center space-y-4 max-w-xl mx-auto">
          <h2 className="text-2xl font-bold text-[#102542]">Interested in a local authority pilot?</h2>
          <p className="text-sm text-[#475569]">
            No pilot is running yet. Registering interest helps scope a future pilot; it does not create an account or connect any agency system.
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
