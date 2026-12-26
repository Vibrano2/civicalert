import React, { useState } from 'react';
import { Report, ReportStatus } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { DemoDataBadge } from '../common/DemoDataBadge';
import { Button } from '../common/Button';
import { reportService } from '../../services/reportService';
import { Flag, CheckCircle2, Clock, Calendar, User, FileText, Image as ImageIcon, ShieldAlert } from 'lucide-react';

interface StatusTimelineProps {
  report: Report;
  onReportUpdated?: (updated: Report) => void;
  interactiveFollowUp?: boolean;
  /**
   * 'demo' (default): seeded/device-only data, follow-up is a browser
   * marker. 'live': API data; follow-up goes through onFollowUp to the
   * server and its real response message is shown.
   */
  mode?: 'demo' | 'live';
  onFollowUp?: () => Promise<string>;
}

export const StatusTimeline: React.FC<StatusTimelineProps> = ({
  report,
  onReportUpdated,
  interactiveFollowUp = true,
  mode = 'demo',
  onFollowUp,
}) => {
  const [isFlagging, setIsFlagging] = useState(false);
  const [flagFeedback, setFlagFeedback] = useState<string | null>(null);

  const stages: { key: ReportStatus; label: string; step: number }[] = [
    { key: 'submitted', label: 'Submitted', step: 1 },
    { key: 'under_review', label: 'Under Review', step: 2 },
    { key: 'in_progress', label: 'In Progress', step: 3 },
    { key: 'resolved', label: 'Resolved', step: 4 },
  ];

  const getStageState = (stageKey: ReportStatus) => {
    const statusOrder: ReportStatus[] = ['submitted', 'under_review', 'in_progress', 'resolved'];
    const currentIndex = statusOrder.indexOf(report.status);
    const stageIndex = statusOrder.indexOf(stageKey);

    if (stageIndex < currentIndex) return 'completed';
    if (stageIndex === currentIndex) return 'current';
    return 'upcoming';
  };

  const [flagError, setFlagError] = useState<string | null>(null);

  const handleFollowUp = async () => {
    setIsFlagging(true);
    setFlagFeedback(null);
    setFlagError(null);
    if (mode === 'live' && onFollowUp) {
      try {
        setFlagFeedback(await onFollowUp());
      } catch (err) {
        setFlagError(
          err instanceof Error ? err.message : 'The follow-up flag could not be sent.'
        );
      } finally {
        setIsFlagging(false);
      }
      return;
    }
    setTimeout(() => {
      const res = reportService.requestFollowUp(
        report.publicId,
        'Citizen community follow-up requested via interactive portal.'
      );
      setIsFlagging(false);
      if (res.success) {
        setFlagFeedback(res.message);
      } else {
        setFlagError(res.message);
      }
      if (res.report && onReportUpdated) {
        onReportUpdated(res.report);
      }
    }, 400);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 lg:p-8 space-y-8">
      {/* Header with ID, Status, and Demo Badge */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
              Public Tracking Reference
            </span>
            {(mode === 'demo' || report.isDemo) && <DemoDataBadge />}
          </div>
          <h3 className="text-2xl font-extrabold text-[#0F2747] flex items-center gap-3">
            <span>{report.publicId}</span>
            <StatusBadge status={report.status} size="md" />
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Category: <strong className="text-slate-700">{report.categoryTitle}</strong> • {report.publicLocation.generalArea}, {report.publicLocation.state}
          </p>
        </div>

        {/* Flag for follow-up */}
        {interactiveFollowUp && (
          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleFollowUp}
              isLoading={isFlagging}
              leftIcon={<Flag className="w-4 h-4 text-[#F6B800]" />}
              className="border-slate-300 text-xs font-semibold py-2"
            >
              Flag for Follow-up{mode === 'demo' ? ` (${report.followUpCount || 0})` : ''}
            </Button>
            <span className="text-xs text-slate-500">
              {mode === 'live'
                ? 'Sends an internal review flag to CivicAlert (one per report per day). It does not promise agency action.'
                : 'Recorded in this browser only — nothing is sent in this demo'}
            </span>
          </div>
        )}
      </div>

      {flagFeedback && (
        <div role="status" className="bg-[#E8F5EC] border border-[#0B7A3E]/30 rounded-lg p-3 text-xs text-[#0B7A3E] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{flagFeedback}</span>
        </div>
      )}

      {flagError && (
        <div role="alert" className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{flagError}</span>
        </div>
      )}

      {/* Stepper Progress Bar */}
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
          Lifecycle Progression
        </h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stages.map((stage) => {
            const state = getStageState(stage.key);
            let pillClass = 'border-slate-200 bg-slate-50 text-slate-400';
            let circleClass = 'bg-slate-200 text-slate-600';

            if (state === 'completed') {
              pillClass = 'border-[#0B7A3E]/30 bg-[#E8F5EC] text-[#0B7A3E]';
              circleClass = 'bg-[#0B7A3E] text-white';
            } else if (state === 'current') {
              pillClass = 'border-[#0F2747] bg-[#0F2747] text-white shadow-xs';
              circleClass = 'bg-[#F6B800] text-[#0F2747]';
            }

            return (
              <div
                key={stage.key}
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${pillClass}`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${circleClass}`}
                >
                  {state === 'completed' ? '✓' : stage.step}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{stage.label}</div>
                  <div className="text-xs opacity-80 uppercase tracking-wider">
                    {state === 'completed' ? 'Passed' : state === 'current' ? 'Current' : 'Pending'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Detailed Chronological Event Timeline */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Recorded Activity Log & Provenance
          </h4>
          <span className="text-xs text-slate-500">
            {report.events.length} event{report.events.length === 1 ? '' : 's'} recorded
          </span>
        </div>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
          {report.events.map((event, idx) => {
            const isLatest = idx === report.events.length - 1;
            const dateStr = new Date(event.createdAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div key={event.id} className="relative group">
                {/* Marker Dot */}
                <div
                  className={`absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center shadow-xs ${
                    isLatest ? 'bg-[#0B7A3E]' : 'bg-slate-400'
                  }`}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>

                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 hover:border-slate-300 transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#0F2747]">
                        {event.eventType.replace(/_/g, ' ').toUpperCase()}
                      </span>
                      <StatusBadge status={event.toStatus} size="sm" showIcon={false} />
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{dateStr}</span>
                    </div>
                  </div>

                  {/* Actor Attribution */}
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-2">
                    <User className="w-3.5 h-3.5 text-[#0B7A3E]" />
                    <span>Actor: {event.actorLabel}</span>
                  </div>

                  {/* Public Note */}
                  <p className="text-sm text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-100">
                    {event.publicNote}
                  </p>

                  {/* Evidence attachment indicator */}
                  {event.evidenceUrl && (
                    <div className="mt-3 flex items-center gap-3 p-2.5 bg-[#E8F5EC]/60 rounded-lg border border-[#0B7A3E]/20">
                      <div className="w-12 h-12 rounded bg-slate-200 overflow-hidden shrink-0">
                        <img
                          src={event.evidenceUrl}
                          alt={event.evidenceLabel || 'Action Evidence'}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-xs">
                        <div className="font-semibold text-[#0B7A3E] flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Supporting Evidence Attached</span>
                        </div>
                        <div className="text-slate-600">
                          {event.evidenceLabel || 'Verification Inspection Media'}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trust & Transparency Note */}
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-500 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        {mode === 'live' ? (
          <p>
            <strong>Recorded timeline:</strong> These are the public events CivicAlert has
            recorded for this report. Internal routing to an organisation is not verified
            agency delivery or acknowledgement, and a status here does not guarantee action
            by any authority.
          </p>
        ) : (
          <p>
            <strong>Demonstration notice:</strong> This timeline shows seeded demonstration data or records stored only in this browser. No moderator or agency has reviewed or acted on these reports, and no status can be changed in this demo.
          </p>
        )}
      </div>
    </div>
  );
};
