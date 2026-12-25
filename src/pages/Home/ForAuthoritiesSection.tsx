import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { INITIAL_DEMO_REPORTS } from '../../data/demoReports';
import { Report } from '../../types';
import {
  Shield,
  Filter,
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  ExternalLink,
  MapPin,
  Clock,
} from 'lucide-react';

export const ForAuthoritiesSection: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [activeReport, setActiveReport] = useState<Report>(INITIAL_DEMO_REPORTS[0]);

  const filteredReports = INITIAL_DEMO_REPORTS.filter((r) => {
    if (selectedCategory !== 'all' && r.categorySlug !== selectedCategory) return false;
    if (selectedStatus !== 'all' && r.status !== selectedStatus) return false;
    return true;
  });

  return (
    <section id="for-authorities" className="py-16 lg:py-24 bg-[#102542] text-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#087F5B] text-white text-xs font-bold uppercase tracking-wider mb-3">
              <span>Agency Workflow Capabilities</span>
              <span className="text-emerald-200">•</span>
              <span>Pilot Preview</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Actionable Intelligence For Sanitation & Environmental Bodies
            </h2>
            <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed">
              A future CivicAlert pilot would give authorised municipal officers, state waste boards, and environmental task forces mapped reports, status audit trails, and jurisdiction-filtered incident queues. This preview is illustrative only — no authority has access or receives reports.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link to="/pilot-request">
              <Button
                variant="primary"
                size="lg"
                className="w-full sm:w-auto font-bold shadow-md bg-[#087F5B] hover:bg-[#066347]"
                rightIcon={<ArrowRight className="w-5 h-5" />}
              >
                Request a Pilot
              </Button>
            </Link>
            <Link to="/for-authorities">
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto text-white border-slate-600 hover:bg-slate-800"
              >
                Learn More
              </Button>
            </Link>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-12 text-sm">
          <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/80">
            <div className="font-bold text-white mb-1 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#087F5B]" />
              <span>Location Triage</span>
            </div>
            <p className="text-xs text-slate-300 leading-normal">
              Filter incoming environmental incidents by State, Local Government Area, and arterial drainage sector.
            </p>
          </div>

          <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/80">
            <div className="font-bold text-white mb-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#087F5B]" />
              <span>Evidence Verification</span>
            </div>
            <p className="text-xs text-slate-300 leading-normal">
              Inspect citizen photo documentation and report timestamps before mobilizing municipal field crews (illustrative preview).
            </p>
          </div>

          <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/80">
            <div className="font-bold text-white mb-1 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#087F5B]" />
              <span>Action Audit Logging</span>
            </div>
            <p className="text-xs text-slate-300 leading-normal">
              Record evacuation schedules, dispatch compactor trucks, and attach completion evidence directly to cases.
            </p>
          </div>

          <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/80">
            <div className="font-bold text-white mb-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F6B800]" />
              <span>Follow-up Monitoring</span>
            </div>
            <p className="text-xs text-slate-300 leading-normal">
              Track community reminder flags and prevent critical stormwater blockages from stalling unaddressed.
            </p>
          </div>
        </div>

        {/* Large Interactive Full-Width Dashboard Preview */}
        <div className="bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">
          {/* Dashboard Header Bar */}
          <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-rose-500" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="ml-2 font-mono text-xs font-semibold text-slate-300 tracking-wider">
                AGENCY CONSOLE • DEMO PILOT INTERFACE
              </span>
            </div>
            <div className="flex items-center gap-3">
              <DemoDataBadge />
              <span className="text-xs text-slate-400">Jurisdiction: Lagos Metropolitan Area</span>
            </div>
          </div>

          {/* Interactive Filters Bar */}
          <div className="p-4 sm:p-6 bg-slate-800/50 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <Filter className="w-3.5 h-3.5" />
                <span>Filters:</span>
              </div>

              {/* Category Filter */}
              <select
                aria-label="Filter by Category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#087F5B]"
              >
                <option value="all">All Categories</option>
                <option value="blocked-drainage">Blocked Drainage</option>
                <option value="illegal-waste">Illegal Waste</option>
                <option value="flooding">Flooding</option>
                <option value="sewage">Sewage Overflow</option>
                <option value="water-pollution">Water Pollution</option>
              </select>

              {/* Status Filter */}
              <select
                aria-label="Filter by Status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#087F5B]"
              >
                <option value="all">All Statuses</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <span className="text-xs text-slate-400">
              Showing {filteredReports.length} demonstration records
            </span>
          </div>

          {/* Table & Detail Split View */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
            {/* Left Column: Report Table */}
            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/70 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  {filteredReports.map((report) => {
                    const isSelected = report.id === activeReport.id;
                    return (
                      <tr
                        key={report.id}
                        onClick={() => setActiveReport(report)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#087F5B]/20 text-white' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-4 py-3.5 font-mono font-bold text-emerald-400">
                          {report.publicId}
                        </td>
                        <td className="px-4 py-3.5 font-medium">{report.categoryTitle}</td>
                        <td className="px-4 py-3.5 text-slate-400 truncate max-w-[140px]">
                          {report.publicLocation.generalArea}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={report.status} size="sm" />
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-emerald-400">
                          {isSelected ? 'Viewing' : 'Inspect'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Right Column: Selected Incident Detail Preview */}
            <div className="lg:col-span-5 p-6 bg-slate-950/40 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Active Incident Inspector
                  </span>
                  <h4 className="text-base font-bold text-white flex items-center gap-2">
                    <span>{activeReport.publicId}</span>
                    <span className="text-xs text-emerald-400 font-normal">
                      • {activeReport.categoryTitle}
                    </span>
                  </h4>
                </div>
                <DemoDataBadge />
              </div>

              {/* Media Preview */}
              {activeReport.media && activeReport.media.length > 0 && (
                <div className="relative rounded-lg overflow-hidden h-36 bg-slate-800 border border-slate-700">
                  <img
                    src={activeReport.media[0].url}
                    alt={activeReport.media[0].alt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-0.5 rounded text-[10px] text-white">
                    Illustrative Photographic Evidence (Demo)
                  </div>
                </div>
              )}

              {/* Title & Description */}
              <div>
                <h5 className="text-xs font-bold text-slate-300 mb-1">{activeReport.title}</h5>
                <p className="text-xs text-slate-400 leading-relaxed bg-slate-900 p-3 rounded-lg border border-slate-800">
                  {activeReport.description}
                </p>
              </div>

              {/* Geographic Coordinates & Notes */}
              <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-900 p-3 rounded-lg border border-slate-800">
                <div>
                  <span className="text-slate-500 block">General Area:</span>
                  <span className="text-slate-300 font-medium">
                    {activeReport.publicLocation.generalArea}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Jurisdiction:</span>
                  <span className="text-slate-300 font-medium">
                    {activeReport.publicLocation.state} ({activeReport.publicLocation.lga || 'Metropolitan'})
                  </span>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-800">
                  <span className="text-slate-500 block">Postcode Reference:</span>
                  <span className="text-slate-300 font-mono">
                    {activeReport.postcodeRaw || 'None provided'} (Illustrative example)
                  </span>
                </div>
              </div>

              {/* Pilot Actions Preview */}
              <div className="pt-2">
                <Link to="/pilot-request" className="block">
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full justify-center bg-[#087F5B] hover:bg-[#066347] font-semibold"
                    leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                  >
                    Request Pilot Access to Manage Reports
                  </Button>
                </Link>
                <p className="text-[10px] text-center text-slate-500 mt-2">
                  Live privileged controls require official institutional authorization, MFA, and vetted data agreement.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
