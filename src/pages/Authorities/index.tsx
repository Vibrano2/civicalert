import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { INITIAL_DEMO_REPORTS } from '../../data/demoReports';
import { Report, ReportStatus } from '../../types';
import { reportService } from '../../services/reportService';
import {
  Building2,
  Shield,
  CheckCircle2,
  Lock,
  ArrowRight,
  Filter,
  Check,
  AlertCircle,
  FileCheck,
  Users,
  MapPin,
} from 'lucide-react';

export const AuthoritiesPage: React.FC = () => {
  const [reports, setReports] = useState<Report[]>(reportService.getAllReports());
  const [selectedReport, setSelectedReport] = useState<Report>(reports[0]);
  const [demoNote, setDemoNote] = useState('');
  const [demoStatus, setDemoStatus] = useState<ReportStatus>('in_progress');
  const [transitionMsg, setTransitionMsg] = useState<string | null>(null);

  const handleSimulateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoNote.trim()) return;

    const res = reportService.updateReportStatus(
      selectedReport.publicId,
      demoStatus,
      demoNote.trim(),
      'Authorized Pilot Agency Officer (Demo)',
      '/assets/photos/phone-thumb-drainage.png'
    );

    if (res.success && res.report) {
      setSelectedReport(res.report);
      setReports(reportService.getAllReports());
      setTransitionMsg(`Simulated event logged: status transitioned to "${demoStatus.replace('_', ' ').toUpperCase()}".`);
      setDemoNote('');
      setTimeout(() => setTransitionMsg(null), 4000);
    }
  };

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
              CivicAlert bridges the communication gap between citizens and municipal service providers by organizing verified environmental documentation into structured, geocoded action queues.
            </p>
          </div>

          <Link to="/pilot-request" className="shrink-0">
            <Button variant="primary" size="lg" className="font-bold shadow-md">
              Request a Pilot
            </Button>
          </Link>
        </div>

        {/* Security & Access Prerequisites */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#087F5B]" />
            <h2 className="text-xl font-bold text-[#102542]">
              Operational Security & Verification Controls
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            In accordance with the CivicAlert Technical Requirements Document (TRD), agency access is restricted to verified entities with defined territorial mandates.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#EAF7F1] text-[#087F5B] flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h3 className="font-bold text-sm text-[#102542]">Mandatory MFA & RBAC</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Agency officers authenticate via hardware or time-based Multi-Factor Authentication with least-privilege role scoping.
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#EAF7F1] text-[#087F5B] flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h3 className="font-bold text-sm text-[#102542]">Strict Jurisdiction Scoping</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Officers only view unredacted incident records originating within their authorized state and local government boundary.
              </p>
            </div>

            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-[#EAF7F1] text-[#087F5B] flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h3 className="font-bold text-sm text-[#102542]">Evidence-Backed Transitions</h3>
              <p className="text-xs text-[#475569] leading-relaxed">
                Statuses cannot advance without recorded action notes or attached photo proof of site remediation.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Agency Demo Console */}
        <div className="bg-[#102542] rounded-3xl p-6 sm:p-10 border border-slate-800 text-white shadow-xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
                Interactive Agency Workflow Demonstration
              </span>
              <h2 className="text-2xl font-bold mt-1">Simulated Agency Action Console</h2>
            </div>
            <DemoDataBadge />
          </div>

          <p className="text-xs sm:text-sm text-slate-300">
            Select an incident below to preview how an agency officer reviews photographic evidence, records inspection notes, and updates incident statuses.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Incident Selection List */}
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Triage Incident Queue ({reports.length})
              </span>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {reports.map((r) => {
                  const isSelected = r.id === selectedReport.id;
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

            {/* Simulated Action Panel */}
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

              {transitionMsg && (
                <div className="p-3 bg-emerald-900/60 border border-emerald-500/40 rounded-lg text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{transitionMsg}</span>
                </div>
              )}

              {/* Photo Evidence */}
              {selectedReport.media && selectedReport.media.length > 0 && (
                <div className="relative rounded-lg overflow-hidden h-40 bg-slate-800 border border-slate-700">
                  <img
                    src={selectedReport.media[0].url}
                    alt={selectedReport.media[0].alt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-0.5 rounded text-[10px] text-white">
                    Photographic Evidence
                  </div>
                </div>
              )}

              {/* Simulated Action Form */}
              <form onSubmit={handleSimulateAction} className="space-y-3 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Transition Status To:
                    </label>
                    <select
                      value={demoStatus}
                      onChange={(e) => setDemoStatus(e.target.value as ReportStatus)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 min-h-[44px]"
                    >
                      <option value="under_review">Under Review</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Action Note:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dispatched desilting tipper gang to Akoka"
                      value={demoNote}
                      onChange={(e) => setDemoNote(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 min-h-[44px]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="bg-[#087F5B] hover:bg-[#066347] font-semibold text-xs"
                    leftIcon={<FileCheck className="w-4 h-4" />}
                  >
                    Record Demonstration Transition
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Next Step CTA */}
        <div className="text-center space-y-4 max-w-xl mx-auto">
          <h2 className="text-2xl font-bold text-[#102542]">Ready to explore a local authority pilot?</h2>
          <p className="text-sm text-[#475569]">
            We are onboarding pilot partners across selected Nigerian municipal zones to measure real-world community impact.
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
