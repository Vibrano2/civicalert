/**
 * Canonical Phase 1 slugs (PRD section 4; backend PHASE1_CATEGORIES).
 * The API rejects anything else with invalid_category, so web, mobile
 * and backend must use exactly these six values.
 */
export type ReportCategorySlug =
  | 'illegal-dumping'
  | 'blocked-drainage'
  | 'flooding'
  | 'sewage-overflow'
  | 'water-pollution'
  | 'other-environmental';

export interface ReportCategory {
  id: string;
  slug: ReportCategorySlug;
  title: string;
  shortDescription: string;
  fullDescription: string;
  iconName: string;
  image: string;
  phase: number;
  active: boolean;
}

export type ReportStatus =
  | 'submitted'
  | 'under_review'
  | 'in_progress'
  | 'resolved'
  | 'rejected'
  | 'duplicate'
  | 'reopened'
  | 'closed_unverified';

export type PostcodeVerificationStatus =
  | 'verified'
  | 'not_found'
  | 'unavailable'
  | 'not_checked';

export type ActorType =
  | 'civicalert_moderator'
  | 'pilot_agency'
  | 'system'
  | 'citizen';

export interface ReportEvent {
  id: string;
  reportId: string;
  eventType: string;
  fromStatus?: ReportStatus;
  toStatus: ReportStatus;
  actorLabel: string;
  actorType: ActorType;
  actorOrg?: string;
  publicNote: string;
  privateNote?: string;
  evidenceUrl?: string;
  evidenceLabel?: string;
  createdAt: string;
}

export interface ReportLocation {
  /** Absent when a moderator hid the public pin; never a precise fallback. */
  lat?: number;
  lng?: number;
  address?: string;
  generalArea: string;
  state: string;
  lga?: string;
}

export interface ReportMediaItem {
  id: string;
  url: string;
  caption?: string;
  alt: string;
  isPublic: boolean;
  moderationStatus: 'approved' | 'pending' | 'redacted';
}

export interface AgencyAssignment {
  id: string;
  name: string;
  category: 'environmental_protection' | 'waste_management' | 'state_ministry' | 'local_council';
  jurisdiction: string;
  routingState: 'suggested' | 'verified_handoff' | 'acknowledged';
  acknowledgedAt?: string;
  notes?: string;
}

export interface Report {
  id: string;
  publicId: string; // e.g., "CA-2026-9842"
  trackingSecretHash?: string;
  categorySlug: ReportCategorySlug;
  categoryTitle: string;
  title: string;
  description: string;
  status: ReportStatus;
  visibility: 'pending_review' | 'public' | 'redacted' | 'rejected';
  
  // Locations: precise is private. Public pins are grid-snapped (demo
  // ~200 m; live API ~1.1 km, coarsenable/hideable by moderators).
  preciseLocation?: {
    lat: number;
    lng: number;
    streetAddress?: string;
  };
  publicLocation: ReportLocation;
  
  postcodeRaw?: string;
  postcodeStatus: PostcodeVerificationStatus;
  postcodeNotes?: string;
  
  hidePublicName: boolean;
  reporterName?: string; // only shown if hidePublicName is false
  reporterContact?: string; // STRICTLY PRIVATE
  
  media: ReportMediaItem[];
  suggestedAgency?: AgencyAssignment;
  
  followUpRequested: boolean;
  followUpCount: number;
  lastFollowUpAt?: string;
  
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  events: ReportEvent[];
}

export interface LegalResource {
  id: string;
  title: string;
  jurisdiction: string;
  citation: string;
  topic: string;
  summary: string;
  citizenRightsAndDuties: string[];
  officialSource: string;
  sourceUrl: string;
  verifiedOn: string;
}

export interface PilotRequestFormData {
  organizationName: string;
  agencyType: string;
  contactName: string;
  officialEmail: string;
  phone: string;
  state: string;
  lgaOrJurisdiction: string;
  operationalNeeds: string;
  agreedToTerms: boolean;
}

export interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}
