import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { reportService } from '../../services/reportService';
import { Report } from '../../types';
import { StatusTimeline } from '../../components/timeline/StatusTimeline';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { IncidentMap } from '../../components/maps/IncidentMap';
import { Button } from '../../components/common/Button';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  AlertCircle,
  ShieldCheck,
  Share2,
  Check,
} from 'lucide-react';

export const ReportDetailsPage: React.FC = () => {
  const { publicId } = useParams<{ publicId: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (publicId) {
      const found = reportService.getPublicReportById(publicId);
      setReport(found || null);
    }
  }, [publicId]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (!report) {
    return (
      <div className="py-20 bg-slate-50 min-h-screen text-center">
        <div className="max-w-md mx-auto px-4 space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#102542]">Report Not Found</h1>
          <p className="text-xs text-slate-500">
            No report found for public ID &quot;{publicId}&quot;. It may be pending moderation or private.
          </p>
          <div className="pt-2">
            <Link to="/reports">
              <Button variant="primary" size="md">
                Browse Public Reports
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const dateStr = new Date(report.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/reports"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#102542]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Incident Directory</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F5B] bg-[#EAF7F1] hover:bg-[#daf0e5] px-3 py-1.5 rounded-lg transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Share Public Incident'}</span>
          </button>
        </div>

        {/* Incident Summary Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
                {report.categoryTitle}
              </span>
              <span className="text-slate-300">•</span>
              <span className="font-mono text-xs font-bold text-slate-500">{report.publicId}</span>
            </div>
            <DemoDataBadge />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102542] tracking-tight">
            {report.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Logged: {dateStr}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#087F5B]" />
              <span>
                {report.publicLocation.generalArea}, {report.publicLocation.state}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#087F5B]" />
              <span>
                Reporter: {report.hidePublicName ? 'Name Withheld by Request' : report.reporterName || 'Citizen Reporter'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Description & Details */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Citizen Hazard Description
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                  {report.description}
                </p>
              </div>

              {/* Location Details Box */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs space-y-2">
                <span className="font-bold text-[#102542] block">
                  Geographic & Postal Reference
                </span>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>
                    <span className="text-slate-400 block text-[11px]">General Area:</span>
                    <span className="font-medium text-slate-700">{report.publicLocation.generalArea}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Jurisdiction:</span>
                    <span className="font-medium text-slate-700">{report.publicLocation.state} ({report.publicLocation.lga || 'Metropolitan'})</span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-200">
                    <span className="text-slate-400 block text-[11px]">Digital Postcode:</span>
                    <span className="font-mono text-slate-700">{report.postcodeRaw || 'Not provided'}</span>
                    <span className="ml-2 text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded font-medium">
                      Postcode not verified
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Media & Location Map Preview */}
            <div className="lg:col-span-5 space-y-4">
              {report.media && report.media.length > 0 && (
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-xs">
                  <img
                    src={report.media[0].url}
                    alt={report.media[0].alt}
                    className="w-full h-56 object-cover"
                  />
                  <div className="p-2.5 bg-white text-[11px] text-slate-500 border-t border-slate-100">
                    Seeded demonstration photo. Reports submitted in this demo are private to the reporter's device and are not published here.
                  </div>
                </div>
              )}

              {/* Approximate Map */}
              <div className="rounded-2xl overflow-hidden border border-slate-200">
                <IncidentMap
                  reports={[report]}
                  selectedReport={report}
                  className="h-44 w-full"
                  center={[report.publicLocation.lat, report.publicLocation.lng]}
                  zoom={14}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <StatusTimeline
          report={report}
          onReportUpdated={(updated) => setReport(updated)}
          interactiveFollowUp={true}
        />
      </div>
    </div>
  );
};
