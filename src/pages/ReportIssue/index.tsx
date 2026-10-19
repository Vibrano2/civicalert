import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { REPORT_CATEGORIES } from '../../data/categories';
import { ReportCategorySlug } from '../../types';
import { reportService } from '../../services/reportService';
import { LocationPickerMap } from '../../components/maps/LocationPickerMap';
import { Button } from '../../components/common/Button';
import { DemoDataBadge } from '../../components/common/DemoDataBadge';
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
  categorySlug: z.enum([
    'illegal-waste',
    'blocked-drainage',
    'flooding',
    'sewage',
    'water-pollution',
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
  postcodeRaw: z.string().optional(),
  hidePublicName: z.boolean().default(true),
  reporterName: z.string().optional(),
  reporterContact: z.string().optional(),
  lat: z.number(),
  lng: z.number(),
  photoUrl: z.string().optional(),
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
      state: 'Lagos',
      generalArea: 'Lagos Mainland / Yaba Axis',
      streetAddress: '',
      postcodeRaw: '',
      hidePublicName: true,
      reporterName: '',
      reporterContact: '',
      lat: 6.5244,
      lng: 3.3792,
      photoUrl: '',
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

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionResult, setSubmissionResult] = useState<{
    publicId: string;
    trackingSecret: string;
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
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      setPhotoError('Unsupported file type. Please upload a JPEG, PNG, or WebP photo.');
      return;
    }

    const maxSizeInBytes = 5 * 1024 * 1024; // 5MB cap
    if (file.size > maxSizeInBytes) {
      setPhotoError('Image size exceeds 5MB limit. Please select a smaller photograph.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setValue('photoUrl', reader.result as string, { shouldValidate: true });
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setValue('photoUrl', '');
    setPhotoError(null);
  };

  const handleUseDemoPhoto = () => {
    setValue('photoUrl', '/assets/photos/demo-report-drainage.png');
    setPhotoError(null);
  };

  // Step navigation helpers before advancing
  const handleNextFromStep = (step: number) => {
    if (step === 1) {
      if (watchedCategory) setCurrentStep(2);
    } else if (step === 2) {
      // Evidence is optional in prototype, but if provided it is valid
      setCurrentStep(3);
    } else if (step === 3) {
      setCurrentStep(4);
    } else if (step === 4) {
      setCurrentStep(5);
    } else if (step === 5) {
      setCurrentStep(6);
    }
  };

  const onFormSubmit = (data: ReportFormValues) => {
    setIsSubmitting(true);

    setTimeout(() => {
      const result = reportService.createReport({
        categorySlug: data.categorySlug,
        title: data.title.trim() || `${REPORT_CATEGORIES.find((c) => c.slug === data.categorySlug)?.title} at ${data.generalArea}`,
        description: data.description.trim() || 'Community environmental hazard documented for review.',
        lat: data.lat,
        lng: data.lng,
        streetAddress: data.streetAddress?.trim(),
        generalArea: data.generalArea.trim() || 'Metropolitan Community',
        state: data.state,
        postcodeRaw: data.postcodeRaw?.trim() || undefined,
        hidePublicName: data.hidePublicName,
        reporterName: data.hidePublicName ? undefined : data.reporterName?.trim(),
        reporterContact: data.reporterContact?.trim() || undefined,
        photoUrl: data.photoUrl || '/assets/photos/demo-report-drainage.png',
        photoAlt: data.title || 'Report evidence photograph',
      });

      setIsSubmitting(false);
      setSubmissionResult({
        publicId: result.report.publicId,
        trackingSecret: result.trackingSecret,
      });
    }, 600);
  };

  const copySecret = () => {
    if (submissionResult) {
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
            <div className="w-16 h-16 bg-[#EAF7F1] text-[#087F5B] rounded-2xl mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 mb-2">
                <DemoDataBadge size="md" />
              </div>
              <h1 className="text-3xl font-extrabold text-[#102542]">
                Demonstration Report Recorded!
              </h1>
              <p className="text-sm text-[#475569] max-w-lg mx-auto">
                Your report has been saved to local browser storage for demonstration and workflow verification.
              </p>
            </div>

            {/* Reference & Secret Card */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-left space-y-4">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Public Report Reference ID
                </span>
                <span className="text-2xl font-mono font-extrabold text-[#102542]">
                  {submissionResult.publicId}
                </span>
                <span className="text-xs text-slate-500 block mt-1">
                  Shareable reference visible on public boards.
                </span>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Private Tracking Secret Token
                  </span>
                  <button
                    type="button"
                    onClick={copySecret}
                    className="text-xs font-semibold text-[#087F5B] hover:underline flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedToken ? 'Copied!' : 'Copy Token'}</span>
                  </button>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-300 font-mono text-sm font-bold text-[#102542] break-all">
                  {submissionResult.trackingSecret}
                </div>
                <span className="text-[11px] text-slate-500 block mt-1">
                  Keep this secret safe. In production, tracking secrets use 128-bit cryptographic randomness and only the secret hash is stored on the server.
                </span>
              </div>
            </div>

            {/* Honest Demo Disclaimer Notice */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 text-left flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>Local Demonstration Notice:</strong> This report is saved locally in demonstration mode and has <strong>not</strong> been submitted to an official government agency or statutory emergency service.
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link to={`/track?ref=${submissionResult.publicId}`} className="w-full sm:w-auto">
                <Button variant="primary" size="lg" className="w-full sm:w-auto font-bold">
                  Track This Report Now
                </Button>
              </Link>
              <Link to="/reports" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  View Public Reports Map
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
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#102542] mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#087F5B]">
              Environmental Reporting Workflow
            </span>
            <DemoDataBadge />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102542] tracking-tight">
            Report an Environmental Issue
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#475569]">
            Step-by-step documentation to capture location, photos, and context for civic oversight.
          </p>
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
                        ? 'bg-[#087F5B] text-white'
                        : isCurrent
                        ? 'bg-[#102542] text-white shadow-xs'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {isPast ? <Check className="w-3.5 h-3.5" /> : stepNum}
                  </div>
                  <span
                    className={`hidden sm:inline text-xs font-semibold ${
                      isCurrent ? 'text-[#102542]' : 'text-slate-600'
                    }`}
                  >
                    {titleText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step Container Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-md">
          {/* STEP 1: CHOOSE ISSUE CATEGORY */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#102542]">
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
                    <div
                      key={cat.id}
                      onClick={() => setValue('categorySlug', cat.slug, { shouldValidate: true })}
                      className={`cursor-pointer rounded-2xl p-4 border-2 transition-all flex items-start gap-4 ${
                        isSelected
                          ? 'border-[#087F5B] bg-[#EAF7F1]/50 shadow-xs ring-1 ring-[#087F5B]'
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
                          <h3 className="font-bold text-sm text-[#102542]">{cat.title}</h3>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#087F5B] text-white flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#475569] mt-1 line-clamp-2">
                          {cat.shortDescription}
                        </p>
                      </div>
                    </div>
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
                <h2 className="text-xl font-bold text-[#102542]">Step 2: Add Photo Evidence</h2>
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
                    <span>✓ Photo attached ready for upload</span>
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
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center space-y-4 hover:border-[#087F5B] transition-colors">
                  <div className="w-12 h-12 rounded-full bg-[#EAF7F1] text-[#087F5B] mx-auto flex items-center justify-center">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="photo-upload"
                      className="cursor-pointer text-sm font-bold text-[#087F5B] hover:underline"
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

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-3">
                    <span className="text-xs text-slate-400">For testing:</span>
                    <button
                      type="button"
                      onClick={handleUseDemoPhoto}
                      className="text-xs font-bold text-[#102542] bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      Use Sample Drainage Photo
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#087F5B] shrink-0 mt-0.5" />
                <p>
                  <strong>Metadata & Privacy Security:</strong> In production, image geolocation EXIF metadata is stripped automatically from public images, and original media is kept in private encrypted storage.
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
                <h2 className="text-xl font-bold text-[#102542]">Step 3: Set Location</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Pinpoint where the incident is occurring using GPS or manual map pin.
                </p>
              </div>

              {/* Leaflet Interactive Map */}
              <LocationPickerMap
                initialLat={watchedLat}
                initialLng={watchedLng}
                onLocationChange={(lat, lng) => {
                  setValue('lat', lat);
                  setValue('lng', lng);
                }}
              />

              {/* Address & Jurisdiction Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="state-select" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="state-select"
                    {...register('state')}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                  >
                    <option value="Lagos">Lagos State</option>
                    <option value="Abuja FCT">Abuja (FCT)</option>
                    <option value="Rivers">Rivers State</option>
                    <option value="Oyo">Oyo State</option>
                    <option value="Kano">Kano State</option>
                    <option value="Enugu">Enugu State</option>
                    <option value="Delta">Delta State</option>
                    <option value="Ogun">Ogun State</option>
                  </select>
                  {errors.state && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.state.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="general-area-input" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                    General Area / Landmark <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="general-area-input"
                    type="text"
                    {...register('generalArea')}
                    placeholder="e.g. Yaba / Akoka axis, near bus stop"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                  />
                  {errors.generalArea && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.generalArea.message}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="street-address-input" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                    Street Address / Detailed Location Description
                  </label>
                  <input
                    id="street-address-input"
                    type="text"
                    {...register('streetAddress')}
                    placeholder="e.g. Opposite St. Finbarr's College, along primary drainage channel"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                  />
                </div>

                {/* Optional Postcode Entry */}
                <div className="sm:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <label htmlFor="postcode-input" className="text-xs font-bold text-[#102542] uppercase tracking-wider">
                      Digital Postcode (Optional)
                    </label>
                    <span className="text-[11px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-semibold border border-amber-300">
                      Postcode not verified
                    </span>
                  </div>
                  <input
                    id="postcode-input"
                    type="text"
                    {...register('postcodeRaw')}
                    placeholder="e.g. 100213"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm font-mono text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                  />
                  <p className="text-[11px] text-slate-500 mt-2">
                    Official NIPOST API integration is gated pending official partnership approval. Postcode entries are labelled illustrative / unverified.
                  </p>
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
                <h2 className="text-xl font-bold text-[#102542]">Step 4: Describe the Issue</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Provide a concise title and clear description of what is happening.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="issue-title" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                    Short Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="issue-title"
                    type="text"
                    {...register('title')}
                    placeholder="e.g. Severe plastic bottle blockage in street drainage channel"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                  />
                  {errors.title && (
                    <p role="alert" className="text-xs text-red-600 mt-1">{errors.title.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="issue-description" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                    Detailed Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="issue-description"
                    rows={4}
                    {...register('description')}
                    placeholder="Describe how long this issue has persisted, the extent of the blockage or hazard, and any impact on road traffic or nearby homes..."
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B]"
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
                <h2 className="text-xl font-bold text-[#102542]">Step 5: Privacy Settings</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Control how your information is displayed on public civic dashboards.
                </p>
              </div>

              <div className="bg-[#EAF7F1] p-5 rounded-2xl border border-[#087F5B]/30 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Controller
                    name="hidePublicName"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="mt-1 w-5 h-5 text-[#087F5B] rounded border-slate-300 focus:ring-[#087F5B]"
                        aria-label="Hide my name from public reports"
                      />
                    )}
                  />
                  <div>
                    <span className="font-bold text-sm text-[#102542] block">
                      Hide my name from public reports
                    </span>
                    <span className="text-xs text-slate-600 leading-relaxed block mt-1">
                      When checked, your report will appear publicly under an anonymous label (e.g. &quot;Citizen Reporter (Name withheld)&quot;).
                    </span>
                  </div>
                </label>

                <div className="pt-3 border-t border-[#087F5B]/20 text-xs text-slate-600">
                  <strong>Important Notice:</strong> Hiding your name on public boards is not the same as full anonymity. If you supply contact details for updates, they remain securely accessible to authorized CivicAlert moderation staff for verification purposes.
                </div>
              </div>

              {!watchedHidePublicName && (
                <div>
                  <label htmlFor="reporter-name" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                    Your Public Display Name
                  </label>
                  <input
                    id="reporter-name"
                    type="text"
                    {...register('reporterName')}
                    placeholder="e.g. Tunde A. or Neighborhood Resident"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="reporter-contact" className="block text-xs font-bold text-[#102542] uppercase tracking-wider mb-1">
                  Private Contact (Optional Email / Phone for Updates)
                </label>
                <input
                  id="reporter-contact"
                  type="text"
                  {...register('reporterContact')}
                  placeholder="e.g. tunde@example.com (Never shown publicly)"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-base sm:text-sm text-[#102542] focus:ring-2 focus:ring-[#087F5B] focus:border-[#087F5B] min-h-[44px]"
                />
                <span className="text-[11px] text-slate-500 block mt-1">
                  Stored confidentially. Used solely for report lifecycle notifications.
                </span>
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
            <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#102542]">Step 6: Review & Submit</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Verify your report details before submitting to the demonstration database.
                </p>
              </div>

              {/* Summary Card */}
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <span className="font-bold text-[#102542] uppercase tracking-wider">
                    Category:
                  </span>
                  <span className="font-bold text-sm text-[#087F5B]">
                    {REPORT_CATEGORIES.find((c) => c.slug === watchedCategory)?.title}
                  </span>
                </div>

                <div>
                  <span className="font-bold text-[#102542] uppercase tracking-wider block mb-1">
                    Title:
                  </span>
                  <div className="text-sm font-semibold text-slate-800">
                    {watchedTitle || 'Environmental Incident Report'}
                  </div>
                </div>

                <div>
                  <span className="font-bold text-[#102542] uppercase tracking-wider block mb-1">
                    Description:
                  </span>
                  <div className="text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                    {watchedDescription || 'No description provided.'}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <span className="font-bold text-[#102542] uppercase tracking-wider block">
                      Location Area:
                    </span>
                    <span className="text-slate-700">
                      {watchedGeneralArea}, {watchedState}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#102542] uppercase tracking-wider block">
                      Coordinates:
                    </span>
                    <span className="font-mono text-slate-600">
                      {watchedLat.toFixed(4)}, {watchedLng.toFixed(4)}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#102542] uppercase tracking-wider block">
                      Postcode:
                    </span>
                    <span className="font-mono text-slate-600">
                      {watchedPostcode || 'None provided'} (Postcode not verified)
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#102542] uppercase tracking-wider block">
                      Public Visibility:
                    </span>
                    <span className="font-semibold text-[#087F5B]">
                      {watchedHidePublicName ? 'Name Hidden' : watchedReporterName || 'Identified'}
                    </span>
                  </div>
                </div>

                {watchedPhotoUrl && (
                  <div className="pt-2">
                    <span className="font-bold text-[#102542] uppercase tracking-wider block mb-2">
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

              {/* Explicit Demo Consent Disclaimer */}
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                  <span>Demonstration Mode Confirmation</span>
                </div>
                <p>
                  By clicking Submit, you acknowledge that this report is saved locally for demonstration and civic-tech architecture testing. It is not transmitted to a government agency or emergency dispatch service.
                </p>
              </div>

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
                  Submit Demonstration Report
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
