import React, { useEffect, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { api, apiErrorText, PublicStats } from '../../services/apiClient';
import { publicMode } from '../../services/publicData';
import { INITIAL_DEMO_REPORTS } from '../../data/demoReports';
import { REPORT_CATEGORIES } from '../../data/categories';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';

/**
 * Public statistics (slice 10). Live counts come from GET /public/stats/
 * with the server's method label shown verbatim. Demonstration reports
 * are always segregated and labelled, never blended into live counts.
 */
export const PublicStatsSection: React.FC = () => {
  const isLive = publicMode() === 'live';
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(isLive);

  useEffect(() => {
    if (!isLive) return;
    let cancelled = false;
    api
      .publicStats()
      .then((result) => {
        if (!cancelled) setStats(result);
      })
      .catch((err) => {
        if (!cancelled) setError(apiErrorText(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isLive]);

  return (
    <section id="public-stats" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-[#E8F5EC] text-[#0B7A3E] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" /> Public Statistics
            </span>
            {!stats && <DemoDataBadge />}
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Published Reports, Counted Honestly
          </h2>
        </div>

        {loading && (
          <p role="status" className="text-center text-sm text-[#475569]">
            Loading public statistics from CivicAlert…
          </p>
        )}

        {stats && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5">
                <div className="text-3xl font-extrabold text-[#0F2747]">{stats.totalApproved}</div>
                <div className="text-xs text-slate-500 mt-1">Approved published reports</div>
              </div>
              {Object.entries(stats.byStatus).slice(0, 3).map(([status, count]) => (
                <div key={status} className="bg-slate-50 rounded-2xl border border-slate-200 p-5">
                  <div className="text-3xl font-extrabold text-[#0F2747]">{count}</div>
                  <div className="text-xs text-slate-500 mt-1 capitalize">
                    {status.replace(/_/g, ' ')}
                  </div>
                </div>
              ))}
            </div>
            {Object.keys(stats.byCategory).length > 0 && (
              <ul className="flex flex-wrap justify-center gap-2 text-xs text-slate-600">
                {Object.entries(stats.byCategory).map(([slug, count]) => (
                  <li key={slug} className="bg-[#E8F5EC] text-[#14532d] rounded-full px-3 py-1 font-semibold">
                    {REPORT_CATEGORIES.find((c) => c.slug === slug)?.title ?? slug}: {count}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-center text-xs text-slate-500">
              Method: {stats.method} Generated {new Date(stats.generatedAt).toLocaleString('en-GB')}.
              Demonstration reports are excluded from these counts.
            </p>
          </div>
        )}

        {!loading && !stats && (
          <div className="max-w-3xl mx-auto bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
            <p className="text-sm font-bold text-amber-900">
              {isLive
                ? 'Live statistics unavailable right now'
                : 'Demonstration mode: no live statistics'}
            </p>
            <p className="text-xs text-amber-900 leading-relaxed">
              {isLive
                ? `${error ?? 'The CivicAlert API could not be reached.'} No numbers are shown rather than invented ones.`
                : 'The CivicAlert API is not configured for this site, so there are no live counts to show.'}{' '}
              The {INITIAL_DEMO_REPORTS.length} seeded demonstration reports on this site are
              illustrative only and are never counted as real reports.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
