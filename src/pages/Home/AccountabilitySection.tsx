import React, { useEffect, useState } from 'react';
import { INITIAL_DEMO_REPORTS } from '../../data/demoReports';
import { StatusTimeline } from '../../components/timeline/StatusTimeline';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { Report } from '../../types';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { projectionToReport, publicMode } from '../../services/publicData';

export const AccountabilitySection: React.FC = () => {
  const isLive = publicMode() === 'live';
  const [selectedReportId, setSelectedReportId] = useState<string>(INITIAL_DEMO_REPORTS[0].id);
  const [reportsList, setReportsList] = useState<Report[]>(INITIAL_DEMO_REPORTS);
  // 'live' only when approved API reports actually loaded; otherwise the
  // seeded demonstration cases stay, clearly labelled as such.
  const [source, setSource] = useState<'live' | 'demo'>('demo');
  const [liveEmpty, setLiveEmpty] = useState(false);

  useEffect(() => {
    if (!isLive) return;
    let cancelled = false;
    api
      .publicReports({ pageSize: 3 })
      .then((page) => {
        if (cancelled) return;
        if (page.results.length > 0) {
          const mapped = page.results.map(projectionToReport);
          setReportsList(mapped);
          setSelectedReportId(mapped[0].id);
          setSource('live');
        } else {
          setLiveEmpty(true);
        }
      })
      .catch(() => {
        // Keep the labelled demonstration cases; never present them as live.
      });
    return () => {
      cancelled = true;
    };
  }, [isLive]);

  const activeReport = reportsList.find((r) => r.id === selectedReportId) || reportsList[0];

  const handleReportUpdated = (updated: Report) => {
    setReportsList((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  };

  return (
    <section id="accountability" className="py-16 lg:py-24 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-[#E8F5EC] text-[#0B7A3E] text-xs font-bold uppercase tracking-wider">
              Public Accountability Engine
            </span>
            {source === 'demo' && <DemoDataBadge />}
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Follow Every Report
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#475569]">
            {source === 'live'
              ? 'Recently approved published reports and their recorded public timelines. Internal routing is not verified agency delivery or acknowledgement.'
              : liveEmpty
                ? 'No approved reports are published yet, so the cases below are seeded demonstration examples showing how a recorded timeline looks. They are not real reports.'
                : 'Stay informed about the status of environmental reports and see available progress updates. The cases below are seeded demonstration examples with illustrative timelines.'}
          </p>
        </div>

        {/* Interactive Case Selector Tabs */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {reportsList.slice(0, 3).map((rep) => {
            const isSelected = rep.id === activeReport.id;
            return (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedReportId(rep.id)}
                className={`px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-all min-h-[44px] flex items-center gap-2 border ${
                  isSelected
                    ? 'bg-[#0F2747] text-white border-[#0F2747] shadow-sm'
                    : 'bg-white text-[#475569] border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span>{rep.publicId}</span>
                <span className="text-xs opacity-75">({rep.categoryTitle})</span>
              </button>
            );
          })}
        </div>

        {/* Main Timeline Card Container */}
        <div className="max-w-4xl mx-auto">
          <StatusTimeline
            report={activeReport}
            onReportUpdated={handleReportUpdated}
            interactiveFollowUp={true}
            mode={source}
            onFollowUp={async () => {
              const res = await api.followUp(activeReport.publicId, {
                reason: 'Community follow-up requested via home page.',
              });
              return res.message;
            }}
          />
        </div>

        {/* Bottom CTA to explore all reports */}
        <div className="mt-10 text-center flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/reports"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0B7A3E] hover:text-[#095F31] transition-colors"
          >
            <span>Explore all public reports on interactive map</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <span className="hidden sm:inline text-slate-300">•</span>
          <Link
            to="/track"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F2747] hover:text-[#0B7A3E] transition-colors"
          >
            <span>Track a specific reference ID</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
