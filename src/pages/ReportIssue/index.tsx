import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { REPORT_CATEGORIES } from '../../data/categories';
import { ReportCategorySlug } from '../../types';
import { reportService } from '../../services/reportService';
import { stripImageMetadata, validatePhotoFile } from '../../services/imageProcessing';
import { NIGERIAN_STATES } from '../../data/nigerianStates';
import { LocationPickerMap } from '../../components/maps/LocationPickerMap';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
import { ModeNotice, HoneypotField } from '../../components/common/ModeNotice';
import { Turnstile } from '../../components/common/Turnstile';
import { api, apiErrorText, isNetworkError } from '../../services/apiClient';
import {
  buildReportFormData,
  newIdempotencyKey,
  publicMode,
} from '../../services/publicData';
import {
  Check,
  ArrowRight,
  ArrowLeft,
  Upload,
  X,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  Copy,
} from 'lucide-react';

export const reportSchema = z.object({
  // Canonical backend slugs (PRD section 4); keep in sync with
  // src/data/categories.ts and backend PHASE1_CATEGORIES.
  categorySlug: z.enum([
    'illegal-dumping',
    'blocked-drainage',
    'flooding',
    'sewage-overflow',
    'water-pollution',
    'other-environmental',
  ]),
  title: z
    .string()
    .min(5, 'Title must be at least 5 characters long')
    .max(120, 'Title cannot exceed 120 characters'),
  description: z
    .string()
    .min(15, 'Please provide at least 15 characters describing the issue')
    .max(2000, 'Description cannot exceed 2000 characters'),
  state: z.string().min(1, 'Please select a state'),
  generalArea: z.string().min(3, 'General area must be at least 3 characters'),
  streetAddress: z.string().optional(),
  lga: z.string().optional(),
  website: z.string().optional(),
  postcodeRaw: z.string().optional(),
  hidePublicName: z.boolean().default(true),
  reporterName: z.string().optional(),
  reporterContact: z.string().optional(),
  // No default pin: undefined until the reporter clicks the map or
  // uses GPS, so a report can never silently inherit someone else's
  // (previously Lagos) coordinates.
  lat: z.number().optional(),
  lng: z.number().optional(),
  photoUrl: z.string().optional(),
  consent: z.boolean().default(false),
}).superRefine((data, ctx) => {
  if (data.lat === undefined || data.lng === undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['lat'],
      message: 'Please set the incident location: click the map or use GPS.',
    });
  }
  if (!data.consent) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['consent'],
      message: 'Please confirm you understand how this report will be handled before submitting.',
    });
  }
  if (!data.hidePublicName && !(data.reporterName ?? '').trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['reporterName'],
      message: 'Enter a display name, or tick "Hide my name".',
    });
  }
});

type ReportFormValues = z.infer<typeof reportSchema>;

export const ReportIssuePage: React.FC = () => {
  const [searchParams] = useSearchParams();

  // Wizard Step: 1 to 6
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Initial category from URL if present
  const categoryParam = searchParams.get('category') as ReportCategorySlug | null;
  const initialCategory: ReportCategorySlug = REPORT_CATEGORIES.some((c) => c.slug === categoryParam)
    ? categoryParam!
    : 'blocked-drainage';

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      categorySlug: initialCategory,
      title: '',
      description: '',
      state: '',
      generalArea: '',
      streetAddress: '',
      lga: '',
      website: '',
      postcodeRaw: '',
      hidePublicName: true,
      reporterName: '',
      reporterContact: '',
      lat: undefined,
      lng: undefined,
      photoUrl: '',
      consent: false,
    },
    mode: 'onTouched',
  });

  // Watch key values
  const watchedCategory = watch('categorySlug');
  const watchedPhotoUrl = watch('photoUrl');
  const watchedLat = watch('lat');
  const watchedLng = watch('lng');
  const watchedHidePublicName = watch('hidePublicName');
  const watchedTitle = watch('title');
  const watchedDescription = watch('description');
  const watchedGeneralArea = watch('generalArea');
  const watchedState = watch('state');
  const watchedStreetAddress = watch('streetAddress');
  const watchedPostcode = watch('postcodeRaw');
  const watchedReporterName = watch('reporterName');

  // Update category when query param changes
  useEffect(() => {
    if (categoryParam && REPORT_CATEGORIES.some((c) => c.slug === categoryParam)) {
      setValue('categorySlug', categoryParam);
    }
  }, [categoryParam, setValue]);

  // Photo State
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);

  // Live API when configured; otherwise the labelled device-only demo.
  const mode = publicMode();
  const isLive = mode === 'live';
  const [honeypot, setHoneypot] = useState('');
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [postcodeLookup, setPostcodeLookup] = useState<string | null>(null);
  const [postcodeChecking, setPostcodeChecking] = useState(false);
  // After a live network failure the user may explicitly save a
  // device-only demo copy; it is never saved silently as a fallback.
  const [pendingDemoData, setPendingDemoData] = useState<ReportFormValues | null>(null);

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionResult, setSubmissionResult] = useState<{
    publicId: string;
    trackingSecret?: string;
    mode: 'live' | 'demo';
    message?: string;
    mediaErrors?: string[];
  } | null>(null);
  const [copiedToken, setCopiedToken] = useState<boolean>(false);

  // Steps definition
  const stepTitles = [
    'Choose Category',
    'Add Evidence',
    'Set Location',
    'Describe Issue',
    'Privacy Choice',
    'Review & Submit',
  ];

  // Handle Photo Upload with Client Validation
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    // Size, declared type AND magic bytes — a renamed non-image file
    // labelled image/png is rejected here, before decoding.
    const validation = await validatePhotoFile(file);
    if (!validation.ok) {
      setPhotoError(validation.error);
      return;
    }

    // Re-encode through a canvas so EXIF/metadata (GPS, camera serial)
    // is stripped before storage. If that fails, refuse the photo —
    // the original file is never stored.
    stripImageMetadata(file)
      .then((dataUrl) => setValue('photoUrl', dataUrl, { shouldValidate: true }))
      .catch((err) =>
        setPhotoError(
          err instanceof Error
            ? err.message
            : 'This photo could not be processed to remove its embedded metadata, so it was not attached. Please try a different photo or continue without one.'
        )
      );
  };

  const removePhoto = () => {
    setValue('photoUrl', '');
    setPhotoError(null);
  };

  // Per-step validation: a step cannot be left until its own fields
  // are valid, with the errors rendered inline on that step.
  const stepFields: Record<number, (keyof ReportFormValues)[]> = {
    1: ['categorySlug'],
    2: [],
    3: ['state', 'generalArea', 'lat', 'lng'],
    4: ['title', 'description'],
    5: ['consent', 'reporterName'],
  };
  const handleNextFromStep = async (step: number) => {
    if (step === 2 && photoError) return;
    const fields = stepFields[step] ?? [];
    const valid = fields.length === 0 ? true : await trigger(fields);
    if (valid) setCurrentStep(step + 1);
  };

  const [submitError, setSubmitError] = useState<string | null>(null);

  const saveDemoReport = async (data: ReportFormValues) => {
    const result = await reportService.createReport({
      categorySlug: data.categorySlug,
      title: data.title.trim(),
      description: data.description.trim(),
      // Validated present by the schema (explicit pin required).
      lat: data.lat as number,
      lng: data.lng as number,
      streetAddress: data.streetAddress?.trim(),
      generalArea: data.generalArea.trim(),
      state: data.state,
      lga: data.lga?.trim() || undefined,
      postcodeRaw: data.postcodeRaw?.trim() || undefined,
      hidePublicName: data.hidePublicName,
      reporterName: data.hidePublicName ? undefined : data.reporterName?.trim(),
      reporterContact: data.reporterContact?.trim() || undefined,
      photoUrl: data.photoUrl || undefined,
      photoAlt: data.title || 'Report evidence photograph',
    });
    setSubmissionResult({
      publicId: result.report.publicId,
      trackingSecret: result.trackingSecret,
      mode: 'demo',
    });
  };

  const onFormSubmit = async (data: ReportFormValues) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setPendingDemoData(null);

    try {
      if (isLive) {
        const address = [data.generalArea.trim(), data.streetAddress?.trim()]
          .filter(Boolean)
          .join(' — ');
        const result = await api.createReport(
          buildReportFormData({
            categorySlug: data.categorySlug,
            title: data.title.trim(),
            description: data.description.trim(),
            lat: data.lat as number,
            lng: data.lng as number,
            state: data.state,
            lga: data.lga?.trim() || undefined,
            address,
            postcode: data.postcodeRaw?.trim() || undefined,
            hidePublicName: data.hidePublicName,
            reporterName: data.hidePublicName ? undefined : data.reporterName?.trim(),
            reporterContact: data.reporterContact?.trim() || undefined,
            photoDataUrl: data.photoUrl || undefined,
            website: honeypot,
          }),
          idempotencyKey
        );
        setSubmissionResult({
          publicId: result.publicId,
          trackingSecret: result.trackingSecret,
          mode: 'live',
          message: result.message,
          mediaErrors: result.mediaErrors,
        });
      } else {
        await saveDemoReport(data);
      }
    } catch (err) {
      if (isLive) {
        setSubmitError(
          `${apiErrorText(err)} Your report has not been received by CivicAlert.`
        );
        if (isNetworkError(err)) setPendingDemoData(data);
      } else {
        setSubmitError(
          err instanceof Error
            ? err.message
            : 'This report could not be saved on this device. Nothing was recorded.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const saveDemoCopyAfterFailure = async () => {
    if (!pendingDemoData) return;
    setIsSubmitting(true);
    try {
      await saveDemoReport(pendingDemoData);
      setPendingDemoData(null);
      setSubmitError(null);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'The demo copy could not be saved on this device.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const checkPostcode = async () => {
    const postcode = (watchedPostcode ?? '').trim();
    if (!postcode) return;
    setPostcodeChecking(true);
    setPostcodeLookup(null);
    try {
      const result = await api.postcodeLookup(postcode);
      setPostcodeLookup(
        result.verificationStatus === 'verified'
          ? `Postcode verified by the configured provider${result.locationDescription ? `: ${result.locationDescription}` : ''}.`
          : `Postcode status: ${result.verificationStatus.replace(/_/g, ' ')}. It will be stored unverified.`
      );
    } catch (err) {
      // Fail-closed: an unavailable lookup never becomes "verified".
      setPostcodeLookup(
        `${apiErrorText(err)} Your postcode will be stored unverified; that does not block your report.`
      );
    } finally {
      setPostcodeChecking(false);
    }
  };

  const copySecret = () => {
    if (submissionResult?.trackingSecret) {
      navigator.clipboard.writeText(submissionResult.trackingSecret);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  // Confirmation screen after submission
  if (submissionResult) {
    return (
      <div className="py-12 lg:py-20 bg-slate-50 min-h-screen">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl space-y-8 text-center">
            {/* Success Icon */}
            <div className="w-16 h-16 bg-[#E8F5EC] text-[#0B7A3E] rounded-2xl mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              {submissionResult.mode === 'demo' && (
                <div className="inline-flex items-center gap-1.5 mb-2">
                  <DemoDataBadge size="md" />
                </div>
              )}
              <h1 className="text-3xl font-extrabold text-[#0F2747]">
                {submissionResult.mode === 'live'
                  ? 'Report Received by CivicAlert'
                  : 'Demonstration Report Saved on This Device'}
              </h1>
              <p className="text-sm text-[#475569] max-w-lg mx-auto">
                {submissionResult.mode === 'live'
                  ? submissionResult.message ??
                    'Your report was received by CivicAlert and is awaiting moderation review. It is not public yet and has not been sent to any agency.'
                  : 'Your report is stored only in this browser. It has not been transmitted to CivicAlert or any agency, it is not published on the public board, and nobody else can see it. Do not use this demonstration for a real emergency — call 112 or 767.'}
              </p>
              {submissionResult.mode === 'live' &&
                submissionResult.mediaErrors &&
                submissionResult.mediaErrors.length > 0 && (
                  <p role="alert" className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 max-w-lg mx-auto">
                    Your report was received, but the photo was not accepted:{' '}
                    {submissionResult.mediaErrors.join(' ')}
                  </p>
                )}
            </div>

            {/* Reference & Secret Card */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-left space-y-4">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  {submissionResult.mode === 'live'
                    ? 'Report Reference ID'
                    : 'Report Reference ID (private to this device)'}
                </span>
                <span className="text-2xl font-mono font-extrabold text-[#0F2747]">
                  {submissionResult.publicId}
                </span>
                <span className="text-xs text-slate-500 block mt-1">
                  {submissionResult.mode === 'live'
                    ? 'Not published yet. Use it with your tracking secret to view your report and its moderation status.'
                    : 'Not published anywhere. Use it with your tracking secret, on this device, to view your report.'}
                </span>
              </div>

              {submissionResult.trackingSecret ? (
              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Private Tracking Secret Token
                  </span>
                  <button
                    type="button"
                    onClick={copySecret}
                    className="text-xs font-semibold text-[#0B7A3E] hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedToken ? 'Copied!' : 'Copy Token'}</span>
                  </button>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-300 font-mono text-sm font-bold text-[#0F2747] break-all">
                  {submissionResult.trackingSecret}
                </div>
                <span className="text-xs text-slate-500 block mt-1">
                  {submissionResult.mode === 'live'
                    ? 'Shown once — save it now. CivicAlert stores only a SHA-256 hash of this secret, so it cannot be shown again or recovered. Anyone with the reference and this secret can view your private report view, so do not share it publicly.'
                    : 'Keep this secret safe — it is the only way to view this report, and it cannot be recovered. It was generated with cryptographic randomness in your browser; only a SHA-256 hash of it is stored, in this browser, with the report.'}
                </span>
              </div>
              ) : (
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">
                  This submission was already received earlier, so no new tracking secret
                  was issued. Use the secret shown when you first submitted.
                </div>
              )}
            </div>

            {submissionResult.mode === 'live' ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 text-left flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
                <div>
                  <strong>What happens next:</strong> a CivicAlert moderator reviews the
                  report (and any photo separately) before anything is published. Internal
                  routing to an organisation, if it happens, is not verified agency delivery
                  or acknowledgement, and no authority is guaranteed to act. This is not an
                  emergency service — call 112 or 767 for emergencies.
                </div>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 text-left flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Local Demonstration Notice:</strong> This report exists only in this browser&apos;s storage and will be lost if that storage is cleared. It has <strong>not</strong> been submitted to CivicAlert, any government agency, or any emergency service, and no one will act on it.
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link to={`/track?ref=${submissionResult.publicId}`} className="w-full sm:w-auto">
                <Button variant="primary" size="lg" className="w-full sm:w-auto font-bold">
                  Track This Report Now
                </Button>
              </Link>
              <Link to="/" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Back to Home
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 lg:py-16 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0F2747] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B7A3E]">
              Environmental Reporting Workflow
            </span>
            {!isLive && <DemoDataBadge />}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F2747] tracking-tight">
            Report an Environmental Issue
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Step-by-step documentation to capture location, photos, and context for civic oversight.
          </p>
          <div className="mt-4">
            {isLive ? (
              <ModeNotice variant="live">
                <strong>Live reporting:</strong> your report is sent to CivicAlert for
                moderation review. It is not published automatically and is not sent to
                any agency on submission. Do not report a real emergency here — call 112
                or 767.
              </ModeNotice>
            ) : (
              <ModeNotice variant="demo">
                <strong>Demonstration only:</strong> the CivicAlert API is not configured
                for this site, so anything you enter is stored only on this device, is not
                transmitted to CivicAlert or any agency, and will not be published or acted
                on. Do not report a real emergency here — call 112 or 767.
              </ModeNotice>
            )}
          </div>
        </div>

        {/* Wizard Stepper Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-xs mb-8">
          <div className="flex items-center justify-between overflow-x-auto pb-2 gap-2">
            {stepTitles.map((titleText, idx) => {
              const stepNum = idx + 1;
              const isPast = stepNum < currentStep;
              const isCurrent = stepNum === currentStep;

              return (
                <button
                  key={stepNum}
                  type="button"
                  onClick={() => {
                    if (stepNum < currentStep) setCurrentStep(stepNum);
                  }}
                  disabled={stepNum > currentStep}
                  className={`flex items-center gap-2 text-left shrink-0 transition-opacity ${
                    isPast ? 'cursor-pointer' : isCurrent ? 'cursor-default' : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                      isPast
                        ? 'bg-[#0B7A3E] text-white'
                        : isCurrent
                        ? 'bg-[#0F2747] text-white shadow-xs'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isPast ? <Check className="w-3.5 h-3.5" /> : stepNum}
                  </div>
                  <span
                    className={`hidden sm:inline text-xs font-semibold ${
                      isCurrent ? 'text-[#0F2747]' : 'text-slate-600'
                    }`}
                  >
                    {titleText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {submitError && currentStep !== 6 && (
          <div role="alert" className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}
        {pendingDemoData && (
          <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-900 text-xs p-3 rounded-lg space-y-2">
            <p>
              The CivicAlert API could not be reached, so nothing was transmitted. You can
              retry, or explicitly save a demonstration copy on this device only — it will
              not reach CivicAlert or any agency.
            </p>
            <Button variant="outline" size="sm" isLoading={isSubmitting} onClick={() => void saveDemoCopyAfterFailure()}>
              Save demonstration copy on this device instead
            </Button>
          </div>
        )}

        {/* Step Container Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-md">
          {/* STEP 1: CHOOSE ISSUE CATEGORY */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F2747]">
                  Step 1: Choose Issue Category <span className="text-red-500">*</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Select the primary Phase 1 environmental hazard you wish to report.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {REPORT_CATEGORIES.map((cat) => {
                  const isSelected = watchedCategory === cat.slug;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      aria-pressed={isSelected}
                      onClick={() => setValue('categorySlug', cat.slug, { shouldValidate: true })}
                      className={`cursor-pointer text-left w-full rounded-2xl p-4 border-2 transition-all flex items-start gap-4 ${
                        isSelected
                          ? 'border-[#0B7A3E] bg-[#E8F5EC]/50 shadow-xs ring-1 ring-[#0B7A3E]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200">
                        <img
                          src={cat.image}
                          alt={cat.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-sm text-[#0F2747]">{cat.title}</h3>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#0B7A3E] text-white flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#475569] mt-1 line-clamp-2">
                          {cat.shortDescription}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {errors.categorySlug && (
                <p role="alert" className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{errors.categorySlug.message}</span>
                </p>
              )}

              <div className="pt-6 border-t border-slate-100 flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleNextFromStep(1)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continue to Evidence
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: ADD EVIDENCE */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F2747]">Step 2: Add Photo Evidence</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Photographic evidence substantiates your report. JPEG, PNG, and WebP files up to 5MB are accepted.
                </p>
              </div>

              {photoError && (
                <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{photoError}</span>
                </div>
              )}

              {watchedPhotoUrl ? (
                <div className="space-y-3">
                  <div className="relative rounded-2xl overflow-hidden border border-slate-300 max-h-72 bg-slate-900 flex items-center justify-center">
                    <img
                      src={watchedPhotoUrl}
                      alt="Uploaded evidence preview"
                      className="max-h-72 w-auto object-contain"
                    />
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="absolute top-3 right-3 bg-red-600 text-white p-2 rounded-full shadow-md hover:bg-red-700 transition-colors"
                      title="Remove Photo"
                      aria-label="Remove uploaded photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>✓ Photo processed on this device (embedded metadata removed) and ready to {isLive ? 'upload with your report' : 'save locally'}</span>
                    <button
                      type="button"
                      onClick={removePhoto}
                      className="text-red-600 font-semibold hover:underline"
                    >
                      Change photo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-4 hover:border-[#0B7A3E] transition-colors">
                  <div className="w-12 h-12 rounded-full bg-[#E8F5EC] text-[#0B7A3E] mx-auto flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="photo-upload"
                      className="cursor-pointer text-sm font-bold text-[#0B7A3E] hover:underline"
                    >
                      Click to browse and upload an image
                    </label>
                    <input
                      id="photo-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      className="sr-only"
                    />
                    <p className="text-xs text-slate-400">Supported: JPEG, PNG, WebP (Max 5MB)</p>
                  </div>

                  <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                    A photo is optional. If you continue without one, no photo will be attached — a sample image is never substituted as your evidence.
                  </p>
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#0B7A3E] shrink-0 mt-0.5" />
                <p>
                  <strong>Metadata & privacy:</strong> your photo is re-encoded in your browser, which removes embedded EXIF metadata such as GPS location and camera serial; the original file is not kept.{' '}
                  {isLive
                    ? 'The cleaned photo is uploaded with your report, re-encoded again on the server, stored privately, and only published if a moderator explicitly approves it.'
                    : 'Nothing is uploaded anywhere in this demonstration.'}
                </p>
              </div>

              <div className="pt-6 border-t border-slate-100 flex justify-between">
                <Button variant="outline" size="md" onClick={() => setCurrentStep(1)}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleNextFromStep(2)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continue to Location
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: SET LOCATION */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F2747]">Step 3: Set Location</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Pinpoint where the incident is occurring using GPS or manual map pin.
                </p>
              </div>

              {/* Leaflet Interactive Map */}
              <LocationPickerMap
                initialLat={watchedLat}
                initialLng={watchedLng}
                onLocationChange={(lat, lng, accuracy) => {
                  setValue('lat', lat, { shouldValidate: true });
                  setValue('lng', lng, { shouldValidate: true });
                  setGpsAccuracy(accuracy ?? null);
                }}
              />
              {errors.lat && (
                <p role="alert" className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{errors.lat.message}</span>
                </p>
              )}
              {watchedLat !== undefined && watchedLng !== undefined && (
                <p className="text-xs text-slate-600">
                  Pin set at {watchedLat.toFixed(4)}, {watchedLng.toFixed(4)}
                  {gpsAccuracy !== null
                    ? ` — GPS accuracy about ±${Math.round(gpsAccuracy)} metres. Drag the pin if it is not on the incident.`
                    : ' — set manually. Drag the pin or click again to correct it.'}
                </p>
              )}

              {/* Address & Jurisdiction Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="state-select" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="state-select"
                    {...register('state')}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  >
                    <option value="">Select a state…</option>
                    {NIGERIAN_STATES.map((stateOption) => (
                      <option key={stateOption.value} value={stateOption.value}>
                        {stateOption.label}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.state.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="general-area-input" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    General Area / Landmark <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="general-area-input"
                    type="text"
                    {...register('generalArea')}
                    placeholder="e.g. Yaba / Akoka axis, near bus stop"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  />
                  {errors.generalArea && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.generalArea.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lga-input" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    Local Government Area (Optional)
                  </label>
                  <input
                    id="lga-input"
                    type="text"
                    {...register('lga')}
                    placeholder="e.g. Lagos Mainland"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="street-address-input" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    Street Address / Detailed Location Description
                  </label>
                  <input
                    id="street-address-input"
                    type="text"
                    {...register('streetAddress')}
                    placeholder="e.g. Opposite St. Finbarr's College, along primary drainage channel"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  />
                </div>

                {/* Optional Postcode Entry */}
                <div className="sm:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <label htmlFor="postcode-input" className="text-xs font-bold text-[#0F2747] uppercase tracking-wider">
                      Digital Postcode (Optional)
                    </label>
                    <span className="text-xs bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-semibold border border-amber-300">
                      Postcode not verified
                    </span>
                  </div>
                  <input
                    id="postcode-input"
                    type="text"
                    {...register('postcodeRaw')}
                    placeholder="e.g. 100213"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm font-mono text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    {isLive
                      ? 'Postcodes are stored unverified unless the configured NIPOST lookup verifies them. A failed or unavailable lookup never blocks your report and is never shown as verified.'
                      : 'Official NIPOST API integration is gated pending official partnership approval. Postcode entries are labelled illustrative / unverified.'}
                  </p>
                  {isLive && (
                    <div className="mt-2 space-y-2">
                      <Button
                        variant="outline"
                        size="sm"
                        isLoading={postcodeChecking}
                        disabled={!(watchedPostcode ?? '').trim()}
                        onClick={() => void checkPostcode()}
                      >
                        Check postcode
                      </Button>
                      {postcodeLookup && (
                        <p role="status" className="text-xs text-slate-700">{postcodeLookup}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 flex justify-between">
                <Button variant="outline" size="md" onClick={() => setCurrentStep(2)}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleNextFromStep(3)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continue to Description
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: DESCRIBE ISSUE */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F2747]">Step 4: Describe the Issue</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Provide a concise title and clear description of what is happening.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="issue-title" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    Short Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="issue-title"
                    type="text"
                    {...register('title')}
                    placeholder="e.g. Severe plastic bottle blockage in street drainage channel"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  />
                  {errors.title && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="issue-description" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    Detailed Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="issue-description"
                    rows={4}
                    {...register('description')}
                    placeholder="Describe how long this issue has persisted, the extent of the blockage or hazard, and any impact on road traffic or nearby homes..."
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E]"
                  />
                  {errors.description && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.description.message}</p>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 flex justify-between">
                <Button variant="outline" size="md" onClick={() => setCurrentStep(3)}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleNextFromStep(4)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continue to Privacy Choice
                </Button>
              </div>
            </div>
          )}

          {/* STEP 5: PRIVACY CHOICE */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#0F2747]">Step 5: Privacy Settings</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {isLive
                    ? 'Control what is shown publicly if a moderator approves your report. Your precise pin, street detail and contact are never published.'
                    : 'Control what is stored with your report on this device. Reports submitted in this demonstration are not published at all.'}
                </p>
              </div>

              <div className="bg-[#E8F5EC] p-5 rounded-2xl border border-[#0B7A3E]/30 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Controller
                    name="hidePublicName"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="mt-1 w-5 h-5 text-[#0B7A3E] rounded border-slate-300 focus:ring-[#0B7A3E]"
                        aria-label="Hide my name from public reports"
                      />
                    )}
                  />
                  <div>
                    <span className="font-bold text-sm text-[#0F2747] block">
                      Hide my name from public reports
                    </span>
                    <span className="text-xs text-slate-600 leading-relaxed block mt-1">
                      {isLive
                        ? 'When checked, your name is not sent with the report at all, and no name is shown if the report is published.'
                        : 'When checked, your name is not stored with the report at all. (Reports in this demonstration are never published, with or without a name.)'}
                    </span>
                  </div>
                </label>

                <div className="pt-3 border-t border-[#0B7A3E]/20 text-xs text-slate-600">
                  {isLive ? (
                    <>
                      <strong>Important notice:</strong> hiding your name is not full
                      anonymity. CivicAlert receives your precise pin and any contact you
                      add so moderators can review the report; scoped staff can see those
                      private fields. The public view only ever shows a grid-snapped pin
                      (about 1.1 km, coarsenable or hideable by moderators), state/LGA and
                      approved content.
                    </>
                  ) : (
                    <>
                      <strong>Important notice:</strong> this demonstration has no backend and no moderation staff. Anything you enter stays in this browser only; hiding your name simply means it is not stored with the report.
                    </>
                  )}
                </div>
              </div>

              {!watchedHidePublicName && (
                <div>
                  <label htmlFor="reporter-name" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                    Your Public Display Name
                  </label>
                  <input
                    id="reporter-name"
                    type="text"
                    {...register('reporterName')}
                    placeholder="e.g. Tunde A. or Neighborhood Resident"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                  />
                  {errors.reporterName && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.reporterName.message}</p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="reporter-contact" className="block text-xs font-bold text-[#0F2747] uppercase tracking-wider mb-1">
                  Contact (Optional — {isLive ? 'private, never published' : 'stored only on this device'})
                </label>
                <input
                  id="reporter-contact"
                  type="text"
                  {...register('reporterContact')}
                  placeholder="e.g. tunde@example.com (Never shown publicly)"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#0F2747] focus:ring-2 focus:ring-[#0B7A3E] focus:border-[#0B7A3E] min-h-[44px]"
                />
                <span className="text-xs text-slate-500 block mt-1">
                  {isLive
                    ? 'Stored privately with your report and never shown publicly. CivicAlert may use it about this report; no notification is guaranteed. Signed-in reporters also get in-app notifications.'
                    : 'Kept only in this browser with your report and never shown publicly. No notifications can be sent in this demonstration, so only add this if you want it recorded locally.'}
                </span>
              </div>

              <div className="bg-amber-50 p-5 rounded-2xl border border-amber-200">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Controller
                    name="consent"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="mt-1 w-5 h-5 text-[#0B7A3E] rounded border-slate-300 focus:ring-[#0B7A3E]"
                        aria-label="I understand how this report will be handled"
                      />
                    )}
                  />
                  <span className="text-sm text-amber-900">
                    {isLive ? (
                      <>
                        <strong>I understand</strong> my report is sent to CivicAlert for
                        moderation, is not published automatically, is not sent to any
                        agency on submission, and no authority is guaranteed to act. It is
                        not for real emergencies (call 112 or 767).
                      </>
                    ) : (
                      <>
                        <strong>I understand</strong> this is a demonstration: my report is stored
                        only in this browser, is not transmitted to CivicAlert or any agency, is not
                        published, and nobody will act on it. It is not for real emergencies (call
                        112 or 767).
                      </>
                    )}
                  </span>
                </label>
                {errors.consent && (
                  <p role="alert" className="text-xs text-red-600 mt-2">{errors.consent.message}</p>
                )}
              </div>

              <div className="pt-6 border-t border-slate-100 flex justify-between">
                <Button variant="outline" size="md" onClick={() => setCurrentStep(4)}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleNextFromStep(5)}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Review Report
                </Button>
              </div>
            </div>
          )}

          {/* STEP 6: REVIEW AND SUBMIT */}
          {currentStep === 6 && (
            <form
              onSubmit={handleSubmit(onFormSubmit, (formErrors) => {
                const stepForField: Record<string, number> = {
                  categorySlug: 1,
                  state: 3,
                  generalArea: 3,
                  lat: 3,
                  lng: 3,
                  title: 4,
                  description: 4,
                  consent: 5,
                  reporterName: 5,
                };
                const badSteps = Object.keys(formErrors)
                  .map((field) => stepForField[field])
                  .filter((step): step is number => step !== undefined);
                setSubmitError(
                  'Some details are missing or invalid. You have been taken back to the first step that needs attention.'
                );
                if (badSteps.length > 0) setCurrentStep(Math.min(...badSteps));
              })}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-bold text-[#0F2747]">Step 6: Review & Submit</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {isLive
                    ? 'Verify your report details before sending them to CivicAlert for moderation review.'
                    : 'Verify your report details before saving them on this device. There is no demonstration database and nothing is transmitted.'}
                </p>
              </div>

              {/* Summary Card */}
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <span className="font-bold text-[#0F2747] uppercase tracking-wider">
                    Category:
                  </span>
                  <span className="font-bold text-sm text-[#0B7A3E]">
                    {REPORT_CATEGORIES.find((c) => c.slug === watchedCategory)?.title}
                  </span>
                </div>

                <div>
                  <span className="font-bold text-[#0F2747] uppercase tracking-wider block mb-1">
                    Title:
                  </span>
                  <div className="text-sm font-semibold text-slate-800">
                    {watchedTitle || 'Environmental Incident Report'}
                  </div>
                </div>

                <div>
                  <span className="font-bold text-[#0F2747] uppercase tracking-wider block mb-1">
                    Description:
                  </span>
                  <div className="text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                    {watchedDescription || 'No description provided.'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <span className="font-bold text-[#0F2747] uppercase tracking-wider block">
                      Location Area:
                    </span>
                    <span className="text-slate-700">
                      {watchedGeneralArea}, {watchedState}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#0F2747] uppercase tracking-wider block">
                      Coordinates:
                    </span>
                    <span className="font-mono text-slate-600">
                      {watchedLat !== undefined && watchedLng !== undefined
                        ? `${watchedLat.toFixed(4)}, ${watchedLng.toFixed(4)}${
                            gpsAccuracy !== null
                              ? ` (GPS ±${Math.round(gpsAccuracy)} m)`
                              : ' (manual pin)'
                          }`
                        : 'No pin set — go back to Step 3'}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#0F2747] uppercase tracking-wider block">
                      Postcode:
                    </span>
                    <span className="font-mono text-slate-600">
                      {watchedPostcode || 'None provided'} (Postcode not verified)
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#0F2747] uppercase tracking-wider block">
                      Public Visibility:
                    </span>
                    <span className="font-semibold text-[#0B7A3E]">
                      {isLive
                        ? 'Pending moderation — not published until approved'
                        : 'Private on this device — not published'}
                      {watchedHidePublicName ? ' • name not stored' : watchedReporterName ? ` • name: ${watchedReporterName}` : ''}
                    </span>
                  </div>
                </div>

                {watchedPhotoUrl && (
                  <div className="pt-2">
                    <span className="font-bold text-[#0F2747] uppercase tracking-wider block mb-2">
                      Attached Photographic Evidence:
                    </span>
                    <div className="w-24 h-24 rounded-lg overflow-hidden border border-slate-300">
                      <img
                        src={watchedPhotoUrl}
                        alt="Evidence preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                )}
              </div>

              {isLive ? (
                <ModeNotice variant="live">
                  <strong>Submission confirmation:</strong> by submitting, your report
                  (including precise pin, private address detail and any cleaned photo) is
                  sent to CivicAlert and held unpublished pending moderation. It is not
                  sent to any government agency or emergency service on submission.
                </ModeNotice>
              ) : (
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span>Demonstration Mode Confirmation</span>
                  </div>
                  <p>
                    By clicking save, you acknowledge that this report is stored only in this browser for demonstration, is not published, and is not transmitted to CivicAlert, any government agency, or any emergency service. Nobody will act on it.
                  </p>
                </div>
              )}
              <HoneypotField value={honeypot} onChange={setHoneypot} />
              {isLive && <Turnstile action="report-create" />}

              {submitError && (
                <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="pt-6 border-t border-slate-100 flex justify-between items-center">
                <Button variant="outline" size="md" onClick={() => setCurrentStep(5)}>
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  isLoading={isSubmitting}
                  className="font-bold shadow-md"
                  rightIcon={<CheckCircle2 className="w-5 h-5" />}
                >
                  {isLive ? 'Submit Report to CivicAlert' : 'Save Demonstration Report on This Device'}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
