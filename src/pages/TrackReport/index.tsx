import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { reportService } from '../../services/reportService';
import { api, apiErrorText, isNetworkError } from '../../services/apiClient';
import { projectionToReport, publicMode } from '../../services/publicData';
import { ModeNotice } from '../../components/common/ModeNotice';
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

  const [secretError, setSecretError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  // Which source the shown report came from; demo fallback after an API
  // outage is labelled, never presented as the live record.
  const [resultSource, setResultSource] = useState<'live' | 'demo' | null>(null);
  const [usedSecret, setUsedSecret] = useState('');
  const isLive = publicMode() === 'live';
  // Guards the ?ref= effect: updating the URL after our own search must
  // not re-run a secret-less search that would re-lock the private view.
  const lastSearchedRef = useRef('');

  const performDemoSearch = async (refId: string, secret: string) => {
    // Device-only demo: secret verified against the SHA-256 hash stored
    // with the report in this browser. A wrong secret unlocks nothing.
    const verified = secret.trim()
      ? await reportService.verifyTrackingSecret(refId, secret)
      : false;
    if (verified) {
      const own = await reportService.getOwnReport(refId, secret);
      if (own) {
        setReport(own);
        setIsPrivateUnlocked(true);
        setResultSource('demo');
        setSearchParams({ ref: own.publicId });
        return true;
      }
    }
    setIsPrivateUnlocked(false);
    if (secret.trim()) {
      setSecretError(
        'That tracking secret does not match this report, so the private reporter view stays locked.'
      );
    }
    const found = reportService.getPublicReportById(refId);
    if (found) {
      setReport(found);
      setResultSource('demo');
      setSearchParams({ ref: found.publicId });
      return true;
    }
    return false;
  };

  const performSearch = async (refId: string, secret: string) => {
    if (!refId.trim()) {
      setError('Please enter a valid report reference ID (e.g. CA-2026-8194).');
      setReport(null);
      setIsPrivateUnlocked(false);
      setSecretError(null);
      setHasSearched(true);
      return;
    }

    lastSearchedRef.current = refId.trim().toUpperCase();
    setError(null);
    setSecretError(null);
    setHasSearched(true);
    setIsSearching(true);
    setUsedSecret(secret.trim());
    try {
      if (isLive) {
        try {
          if (secret.trim()) {
            // Server-side verification; wrong secret is a 403 and the
            // private view stays locked (no demo fallback unlock).
            const own = await api.trackReport(refId.trim(), secret.trim());
            const mapped = projectionToReport(own);
            setReport(mapped);
            setIsPrivateUnlocked(true);
            setResultSource('live');
            setSearchParams({ ref: mapped.publicId });
            return;
          }
          const found = await api.publicReport(refId.trim());
          const mapped = projectionToReport(found);
          setReport(mapped);
          setIsPrivateUnlocked(false);
          setResultSource('live');
          setSearchParams({ ref: mapped.publicId });
          return;
        } catch (err) {
          if (isNetworkError(err)) {
            const foundDemo = await performDemoSearch(refId, secret);
            setError(
              foundDemo
                ? 'The CivicAlert API could not be reached, so this is the device-only demonstration record, not the live report.'
                : 'The CivicAlert API could not be reached, and no demonstration report on this device matches that reference. Nothing was verified.'
            );
            if (!foundDemo) setReport(null);
            return;
          }
          setReport(null);
          setIsPrivateUnlocked(false);
          if (secret.trim()) {
            setSecretError(
              'That tracking secret does not match this report, so the private reporter view stays locked.'
            );
          }
          setError(
            secret.trim()
              ? `No report could be unlocked for "${refId}". Check the reference and tracking secret. Unpublished reports are only visible with their secret or to their signed-in reporter.`
              : `No published report found matching "${refId}". It may still be awaiting moderation, was not approved, or the reference is wrong. If it is your report, enter its tracking secret.`
          );
          return;
        }
      }
      const foundDemo = await performDemoSearch(refId, secret);
      if (!foundDemo) {
        setReport(null);
        setError(
          `No public report found matching "${refId}". If this is a report you submitted in this demonstration, it is stored only on the device where you submitted it and needs its tracking secret. Otherwise check the reference or try one of the demonstration IDs.`
        );
      }
    } catch (err) {
      setReport(null);
      setError(apiErrorText(err));
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (initialRef && initialRef.trim().toUpperCase() !== lastSearchedRef.current) {
      void performSearch(initialRef, '');
    }
    // performSearch is intentionally not a dependency: it reads current
    // form state and re-running it on identity change would loop.
  }, [initialRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performSearch(searchInput, secretInput);
  };

  const handleSelectSample = (sampleId: string) => {
    setSearchInput(sampleId);
    setSecretInput('');
    void performSearch(sampleId, '');
  };

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Back Link & Header */}
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F2747] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
              Transparent Tracking Portal
            </span>
            {!isLive && <DemoDataBadge />}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Track an Environmental Report
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            {isLive
              ? 'Enter a report reference to see its recorded status history. Published reports are public; your own unpublished report needs its tracking secret (verified by CivicAlert) or your signed-in account. Do not use CivicAlert for real emergencies (call 112 or 767).'
              : 'Enter a report reference to see its recorded status history. Seeded demonstration reports are public; a report you submitted in this demo is stored only on this device and also needs its tracking secret. Nothing here is transmitted to CivicAlert or any agency — do not use this demo for real emergencies (call 112 or 767).'}
          </p>
        </div>

        {/* Search Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="ref-input" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider">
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
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-base font-mono font-bold text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                />
              </div>
            </div>

            {/* Optional Tracking Secret for Private Reporter View */}
            <div className="space-y-1 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label htmlFor="secret-input" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider">
                  Tracking Secret Token <span className="text-slate-400 font-normal">(Optional — for Private Reporter View)</span>
                </label>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#0B7A3E]" />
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
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                />
              </div>
              <p className="text-xs text-slate-500 leading-normal">
                {isLive
                  ? 'Enter the tracking secret shown once when you submitted. CivicAlert checks it server-side against its stored hash; a wrong secret unlocks nothing. The secret itself is never stored by CivicAlert.'
                  : 'If you submitted this report on this device, enter the tracking secret you were shown. It is checked against a hash stored with the report in this browser; a wrong secret unlocks nothing. No notifications exist in this demonstration.'}
              </p>
            </div>

            <div className="pt-2">
              <Button type="submit" variant="primary" size="md" isLoading={isSearching} className="font-bold w-full sm:w-auto">
                Look Up Report
              </Button>
            </div>
          </form>

          {/* Sample IDs Helper (demo only; never live records) */}
          {!isLive && (
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Try demonstration cases:</span>
            {['CA-2026-8194', 'CA-2026-4412', 'CA-2026-3091', 'CA-2026-7731'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSelectSample(sample)}
                className="font-mono text-[#0B7A3E] hover:text-[#095F31] bg-[#E8F5EC] hover:bg-[#daf0e5] px-2.5 py-1 rounded-md font-semibold transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>
          )}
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

        {secretError && (
          <div role="alert" className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-amber-900 text-xs flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>{secretError}</p>
          </div>
        )}

        {/* Empty State before search */}
        {!hasSearched && !report && (
          <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
              <FileQuestion className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#0F2747]">No Report Currently Selected</h2>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Enter a reference code above or choose one of the sample demonstration cases to inspect its recorded timeline.
            </p>
          </div>
        )}

        {/* Found Report Result */}
        {report && (
          <div className="space-y-6">
            {isPrivateUnlocked && (
              <div className="bg-[#E8F5EC] border border-[#0B7A3E]/30 rounded-2xl p-4 text-xs text-[#0B7A3E] flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>
                  {resultSource === 'live' ? (
                    <>
                      <strong>Tracking secret verified by CivicAlert:</strong> you are
                      viewing your private reporter view, including its moderation
                      visibility. The public board only ever shows the approved,
                      grid-snapped projection.
                    </>
                  ) : (
                    <>
                      <strong>Tracking secret verified:</strong> This secret matches the report stored on this device, so you are viewing your full device-local record. It has not been transmitted to CivicAlert or any agency, and no notifications are enabled.
                    </>
                  )}
                </span>
              </div>
            )}

            {resultSource === 'demo' && isLive && (
              <ModeNotice variant="unreachable">
                <strong>Demonstration fallback:</strong> the API was unreachable, so the
                record below is device-only demo data, not a live CivicAlert report.
              </ModeNotice>
            )}
            <StatusTimeline
              report={report}
              onReportUpdated={(updated) => setReport(updated)}
              interactiveFollowUp={true}
              mode={resultSource === 'live' ? 'live' : 'demo'}
              onFollowUp={async () => {
                const res = await api.followUp(report.publicId, {
                  reason: 'Reporter follow-up requested via tracking portal.',
                  ...(usedSecret ? { trackingSecret: usedSecret } : {}),
                });
                return res.message;
              }}
            />

            {/* Privacy Note */}
            <div className="bg-slate-100 rounded-xl p-4 text-xs text-slate-500 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <p>
                <strong>Public view privacy:</strong> Reporter contact details and precise coordinates are never included in the public view; only an approximate grid-snapped location ({isLive && resultSource === 'live' ? 'about 1.1 km, coarsenable or hideable by moderators' : 'demo grid'}) is shown. To view this incident on the map alongside nearby community reports, visit the{' '}
                <Link to="/reports" className="text-[#0B7A3E] font-semibold underline">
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
