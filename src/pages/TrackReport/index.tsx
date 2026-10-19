import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { reportService } from '../../services/reportService';
import { Report } from '../../types';
import { StatusTimeline } from '../../components/timeline/StatusTimeline';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { Button } from '../../components/common/Button';
import {
  Search,
  AlertCircle,
  ArrowLeft,
  ShieldAlert,
  KeyRound,
  FileQuestion,
  Lock,
} from 'lucide-react';

export const TrackReportPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRef = searchParams.get('ref') || '';

  const [searchInput, setSearchInput] = useState<string>(initialRef);
  const [secretInput, setSecretInput] = useState<string>('');
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [isPrivateUnlocked, setIsPrivateUnlocked] = useState<boolean>(false);

  const performSearch = (refId: string) => {
    if (!refId.trim()) {
      setError('Please enter a valid report reference ID (e.g. CA-2026-8194).');
      setReport(null);
      setHasSearched(true);
      return;
    }

    setError(null);
    setHasSearched(true);
    const found = reportService.getReportByPublicId(refId);

    if (found) {
      setReport(found);
      setSearchParams({ ref: found.publicId });
      // If secret token is provided (in demo mode, any secret token with TRK- unlocks)
      if (secretInput.trim().toUpperCase().startsWith('TRK-') || secretInput.trim().length > 6) {
        setIsPrivateUnlocked(true);
      } else {
        setIsPrivateUnlocked(false);
      }
    } else {
      setReport(null);
      setError(
        `No report found matching "${refId}". Please check the reference format or try one of the demonstration IDs.`
      );
    }
  };

  useEffect(() => {
    if (initialRef) {
      performSearch(initialRef);
    }
  }, [initialRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(searchInput);
  };

  const handleSelectSample = (sampleId: string) => {
    setSearchInput(sampleId);
    performSearch(sampleId);
  };

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Link & Header */}
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#102542] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Transparent Tracking Portal
            </span>
            <DemoDataBadge />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
            Track an Environmental Report
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Enter your public reference ID to inspect verified status history, moderator actions, and community follow-up records.
          </p>
        </div>

        {/* Search Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="ref-input" className="block text-xs font-bold text-[#102542] uppercase tracking-wider">
                Public Report Reference ID <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="ref-input"
                  type="text"
                  placeholder="e.g. CA-2026-8194"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-base font-mono font-bold text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                />
              </div>
            </div>

            {/* Optional Tracking Secret for Private Reporter View */}
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label htmlFor="secret-input" className="block text-xs font-bold text-[#102542] uppercase tracking-wider">
                  Tracking Secret Token <span className="text-slate-400 font-normal">(Optional — for Private Reporter View)</span>
                </label>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#087F5B]" />
                  <span>Never shared publicly</span>
                </span>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="secret-input"
                  type="password"
                  placeholder="e.g. TRK-xxxx-xxxx-xxxx"
                  value={secretInput}
                  onChange={(e) => setSecretInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                />
              </div>
              <p className="text-[11px] text-slate-500 leading-normal">
                If you submitted this report, entering your secret token simulates authorized reporter access to private notifications.
              </p>
            </div>

            <div className="pt-2">
              <Button type="submit" variant="primary" size="md" className="font-bold w-full sm:w-auto">
                Look Up Report
              </Button>
            </div>
          </form>

          {/* Sample IDs Helper */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Try demonstration cases:</span>
            {['CA-2026-8194', 'CA-2026-4412', 'CA-2026-3091', 'CA-2026-7731'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSelectSample(sample)}
                className="font-mono text-[#087F5B] hover:text-[#066347] bg-[#EAF7F1] hover:bg-[#daf0e5] px-2.5 py-1 rounded-md font-semibold transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Error Notice */}
        {error && (
          <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-900 text-sm flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Report Not Found</strong>
              <p className="mt-1 text-xs text-rose-800">{error}</p>
            </div>
          </div>
        )}

        {/* Empty State before search */}
        {!hasSearched && !report && (
          <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <FileQuestion className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#102542]">No Report Currently Selected</h2>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Enter a reference code above or choose one of the sample demonstration cases to inspect the live accountability timeline.
            </p>
          </div>
        )}

        {/* Found Report Result */}
        {report && (
          <div className="space-y-6">
            {isPrivateUnlocked && (
              <div className="bg-[#EAF7F1] border border-[#087F5B]/30 rounded-2xl p-4 text-xs text-[#087F5B] flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Reporter Verification Active:</strong> Viewing report with private reporter credentials. Contact details and internal follow-up notifications enabled.
                </span>
              </div>
            )}

            <StatusTimeline
              report={report}
              onReportUpdated={(updated) => setReport(updated)}
              interactiveFollowUp={true}
            />

            {/* Privacy Note */}
            <div className="bg-slate-100 rounded-xl p-4 text-xs text-slate-500 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <p>
                <strong>Public Projection Privacy:</strong> Sensitive reporter contact details and precise home coordinates are withheld from public view. To view this incident on the map alongside nearby community reports, visit the{' '}
                <Link to="/reports" className="text-[#087F5B] font-semibold underline">
                  Public Reports Map
                </Link>
                .
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
