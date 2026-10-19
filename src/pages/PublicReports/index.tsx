import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { reportService } from '../../services/reportService';
import { REPORT_CATEGORIES } from '../../data/categories';
import { Report, ReportCategorySlug, ReportStatus } from '../../types';
import { IncidentMap } from '../../components/maps/IncidentMap';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { Button } from '../../components/common/Button';
import {
  Filter,
  Search,
  MapPin,
  Calendar,
  Eye,
  ArrowRight,
  ShieldAlert,
  Layers,
} from 'lucide-react';

export const PublicReportsPage: React.FC = () => {
  const [reports] = useState<Report[]>(reportService.getPublicReports());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeReport, setActiveReport] = useState<Report | null>(null);

  const filteredReports = reports.filter((r) => {
    if (selectedCategory !== 'all' && r.categorySlug !== selectedCategory) return false;
    if (selectedStatus !== 'all' && r.status !== selectedStatus) return false;
    if (selectedState !== 'all' && r.publicLocation.state !== selectedState) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = r.publicId.toLowerCase().includes(q);
      const matchTitle = r.title.toLowerCase().includes(q);
      const matchArea = r.publicLocation.generalArea.toLowerCase().includes(q);
      const matchCat = r.categoryTitle.toLowerCase().includes(q);
      if (!matchId && !matchTitle && !matchArea && !matchCat) return false;
    }

    return true;
  });

  const availableStates = Array.from(new Set(reports.map((r) => r.publicLocation.state)));

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                Public Civic Incident Directory
              </span>
              <DemoDataBadge />
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
              Community Environmental Reports
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#475569] max-w-2xl">
              Explore documented environmental hazards across Nigerian communities. Public coordinates are snapped to an approximate 200-metre grid to protect reporter privacy.
            </p>
          </div>

          <Link to="/report">
            <Button variant="primary" size="md" className="font-bold shrink-0">
              Report an Issue
            </Button>
          </Link>
        </div>

        {/* Map and Filters Layout */}
        <div className="space-y-6">
          {/* Interactive Leaflet Map */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
            <IncidentMap
              reports={filteredReports}
              selectedReport={activeReport}
              onSelectReport={(r) => setActiveReport(r)}
              className="h-80 sm:h-96 w-full rounded-xl overflow-hidden"
            />
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Search input */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by ID, keyword, or area..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                />
              </div>

              {/* Dropdown Filters */}
              <div className="flex flex-wrap items-center gap-3">
                {/* Category Filter */}
                <select
                  aria-label="Filter by Category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-slate-50 border border-slate-300 text-xs sm:text-sm text-[#102542] rounded-lg px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                >
                  <option value="all">All Categories</option>
                  {REPORT_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  aria-label="Filter by Status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="bg-slate-50 border border-slate-300 text-xs sm:text-sm text-[#102542] rounded-lg px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>

                {/* State Filter */}
                <select
                  aria-label="Filter by State"
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="bg-slate-50 border border-slate-300 text-xs sm:text-sm text-[#102542] rounded-lg px-3 py-2 font-medium focus:outline-none focus:ring-2 focus:ring-[#087F5B] min-h-[44px]"
                >
                  <option value="all">All States</option>
                  {availableStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
              <span>Showing {filteredReports.length} publicly approved demonstration incidents</span>
              {(selectedCategory !== 'all' || selectedStatus !== 'all' || selectedState !== 'all' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSelectedStatus('all');
                    setSelectedState('all');
                    setSearchQuery('');
                  }}
                  className="text-[#087F5B] font-semibold hover:underline"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReports.map((report) => {
              const isSelected = activeReport?.id === report.id;
              const dateStr = new Date(report.createdAt).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              });

              return (
                <div
                  key={report.id}
                  onClick={() => setActiveReport(report)}
                  className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected ? 'ring-2 ring-[#087F5B] border-[#087F5B]' : 'border-slate-200'
                  }`}
                >
                  {/* Media Thumbnail */}
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    {report.media && report.media.length > 0 ? (
                      <img
                        src={report.media[0].url}
                        alt={report.media[0].alt}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                        No photograph supplied
                      </div>
                    )}
                    <div className="absolute top-3 left-3">
                      <StatusBadge status={report.status} size="sm" />
                    </div>
                    <div className="absolute top-3 right-3">
                      <DemoDataBadge />
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                        <span className="font-mono font-bold text-[#102542]">{report.publicId}</span>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{dateStr}</span>
                        </div>
                      </div>

                      <h3 className="font-bold text-base text-[#102542] line-clamp-1">
                        {report.title}
                      </h3>

                      <p className="text-xs text-[#475569] mt-2 line-clamp-2 leading-relaxed">
                        {report.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-[#087F5B] shrink-0" />
                        <span className="truncate">
                          {report.publicLocation.generalArea}, {report.publicLocation.state}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-400">
                          {report.events.length} update{report.events.length === 1 ? '' : 's'} recorded
                        </span>
                        <Link
                          to={`/reports/${report.publicId}`}
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#087F5B] hover:text-[#066347]"
                        >
                          <span>Full Timeline</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredReports.length === 0 && (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
              <p className="text-base font-bold text-[#102542]">No reports match your filters</p>
              <p className="text-xs text-slate-500 mt-1">
                Try resetting category, state, or search keywords.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
