export type UserRole =
  | "guest"
  | "user"
  | "business_owner"
  | "volunteer"
  | "masjid_admin"
  | "moderator"
  | "admin"
  | "super_admin";

export type LanguageCode = "en" | "hi" | "ur" | "mr";

export type PrayerMethodId =
  | "Karachi"
  | "MuslimWorldLeague"
  | "UmmAlQura"
  | "Egyptian"
  | "NorthAmerica"
  | "Dubai"
  | "Singapore";

export type AsrSchoolId = "Hanafi" | "Shafi";

export type PrayerKey = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";
export type JamaatPrayerKey = "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" | "jumuah" | "eid";

export type BusinessStatus = "draft" | "pending" | "live" | "rejected" | "suspended";
export type BusinessTag = "Muslim-owned" | "Halal" | "Home visit" | "Free estimate";

export interface TimeRange {
  open: string; // "HH:MM" 24-hour local time
  close: string; // "HH:MM" 24-hour local time (may be <= open for overnight)
}

export type WeekdayKey = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface WeeklyHours {
  mode: "custom" | "24h" | "appointment";
  days: Record<WeekdayKey, { closed: boolean; ranges: TimeRange[] }>;
}

export interface NotificationPrefs {
  prayerReminders: Record<"fajr" | "dhuhr" | "asr" | "maghrib" | "isha", { enabled: boolean; minutesBefore: number }>;
  janazaAlerts: boolean;
  janazaRadiusKm: 5 | 10 | 25;
  masjidAnnouncements: boolean;
  campaignUpdates: boolean;
}

export interface PrayerAdjustments {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface Profile {
  id: string;
  displayName: string;
  email: string;
  avatarUrl?: string;
  phone?: string;
  areaText: string;
  localityId: string;
  language: LanguageCode;
  role: "user" | "moderator" | "admin" | "super_admin";
  prayerMethod: PrayerMethodId;
  asrSchool: AsrSchoolId;
  prayerAdjustments: PrayerAdjustments;
  hijriOffset: number; // -2 to +2
  primaryMasjidId?: string;
  notificationPrefs: NotificationPrefs;
  createdAt: string;
  isDemo?: boolean;
}

export interface Category {
  id: string;
  parentId?: string | null;
  slug: string;
  name: string;
  icon: string;
  tint: "powder" | "mint" | "blush" | "cream";
  sort: number;
  synonyms: string[];
  subcategories: string[];
}

export interface BusinessPhoto {
  id: string;
  url: string;
  alt: string;
  sort: number;
}

export interface Business {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  categoryIds: string[];
  phone: string;
  whatsapp?: string;
  showPhone: boolean;
  showWhatsapp: boolean;
  email?: string;
  website?: string;
  googleMapsUrl?: string;
  instagram?: string;
  addressText: string;
  landmark?: string;
  locality: string;
  city: string;
  lat: number;
  lng: number;
  hours: WeeklyHours;
  is24h: boolean;
  languages: string[];
  tags: BusinessTag[];
  halalVerified: boolean;
  logoUrl?: string;
  photos: BusinessPhoto[];
  status: BusinessStatus;
  rejectionReason?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  avgRating: number;
  reviewCount: number;
  isDemo: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  businessId: string;
  userId: string;
  userName: string;
  rating: number; // 1-5
  body: string;
  ownerReply?: string;
  ownerReplyAt?: string;
  status: "visible" | "hidden";
  reportCount: number;
  isDemo: boolean;
  createdAt: string;
}

export type MasjidFacility =
  | "womens_section"
  | "wudu_area"
  | "parking"
  | "wheelchair_access"
  | "ac"
  | "madrasa";

export interface DonationInfo {
  upiId?: string;
  upiName?: string;
  upiQrUrl?: string;
  bankAccountName?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  cashContactName?: string;
  cashContactPhone?: string;
  cashContactWhatsapp?: string;
  cashNote?: string;
}

export interface JamaatTimeEntry {
  id: string;
  masjidId: string;
  prayer: JamaatPrayerKey;
  time: string; // "HH:MM"
  khutbahTime?: string; // for jumuah
  effectiveFrom: string; // ISO date
  updatedBy: string;
  updatedAt: string;
}

export interface Masjid {
  id: string;
  name: string;
  slug: string;
  addressText: string;
  googleMapsUrl?: string;
  locality: string;
  city: string;
  lat: number;
  lng: number;
  phones: string[];
  showCommitteeContact: boolean;
  facilities: MasjidFacility[];
  photoUrl?: string;
  verified: boolean;
  verifiedAt?: string;
  verifiedBy?: string;
  donationInfo: DonationInfo;
  jamaatTimes: JamaatTimeEntry[];
  adminUserIds: string[];
  followerCount: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MasjidClaim {
  id: string;
  masjidId: string;
  masjidName: string;
  userId: string;
  userName: string;
  roleTitle: string;
  phone: string;
  note: string;
  proofUrl?: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export type AnnouncementType = "general" | "event" | "janaza" | "urgent";

export interface Announcement {
  id: string;
  masjidId: string;
  masjidName: string;
  authorId: string;
  type: AnnouncementType;
  title: string;
  body: string;
  deceasedName?: string; // optional for janaza
  placeText?: string;
  locality: string;
  lat: number;
  lng: number;
  eventAt?: string;
  expiresAt: string;
  status: "live" | "expired" | "removed";
  isDemo: boolean;
  createdAt: string;
}

export type CampaignType = "general" | "family_need" | "seasonal";
export type CharityCategory = "money" | "clothes" | "food_supply";
export type CampaignStatus = "draft" | "pending" | "live" | "rejected" | "completed" | "closed";

export interface CampaignUpdate {
  id: string;
  campaignId: string;
  authorId: string;
  body: string;
  photoPaths: string[]; // parcel/item illustrations only, never people
  createdAt: string;
}

export interface Campaign {
  id: string;
  masjidId: string;
  masjidName: string;
  masjidVerified: boolean;
  organizerId: string;
  type: CampaignType;
  charityCategory: CharityCategory;
  title: string;
  description: string;
  locality: string;
  goalAmount?: number;
  confirmedAmount: number;
  urgency: "normal" | "urgent";
  deadline?: string;
  status: CampaignStatus;
  rejectionReason?: string;
  coverUrl?: string;
  donationInfoOverride?: DonationInfo;
  updates: CampaignUpdate[];
  followerCount: number;
  isDemo: boolean;
  createdAt: string;
}

export type PledgeMode = "upi" | "bank" | "cash";
export type PledgeStatus = "reported" | "confirmed" | "not_received";

export interface Pledge {
  id: string;
  campaignId?: string;
  campaignTitle?: string;
  masjidId: string;
  masjidName: string;
  donorId: string;
  donorName: string;
  amount: number;
  mode: PledgeMode;
  isAnonymous: boolean;
  note?: string;
  status: PledgeStatus;
  confirmedBy?: string;
  confirmedAt?: string;
  isDemo: boolean;
  createdAt: string;
}

export type NeedCategory =
  | "food_ration"
  | "medical"
  | "education_fees"
  | "rent_utilities"
  | "marriage_assistance"
  | "other";

export type HelpRequestStatus =
  | "submitted"
  | "under_verification"
  | "verified"
  | "being_helped"
  | "fulfilled"
  | "closed";

export interface HelpRequestNote {
  id: string;
  requestId: string;
  authorId: string;
  authorRole: "requester" | "masjid_admin" | "moderator";
  body: string;
  createdAt: string;
}

export interface HelpRequest {
  id: string;
  requesterId: string;
  requesterFirstName: string;
  createdById: string;
  needCategory: NeedCategory;
  householdSize: number;
  description?: string;
  locality: string;
  approxLat?: number;
  approxLng?: number;
  contactPhone: string;
  contactWhatsapp?: string;
  assignedMasjidId: string;
  assignedMasjidName: string;
  consentAt: string;
  status: HelpRequestStatus;
  verifiedBy?: string;
  notes: HelpRequestNote[];
  withdrawnAt?: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export type VolunteerSkill =
  | "deliver_food"
  | "transport"
  | "medical_help"
  | "teaching"
  | "other";

export interface Volunteer {
  id: string;
  userId: string;
  userName: string;
  skills: VolunteerSkill[];
  areas: string[];
  availability: {
    days: WeekdayKey[];
    slots: ("morning" | "afternoon" | "evening")[];
  };
  hasVehicle: boolean;
  phone: string;
  status: "pending" | "verified" | "suspended";
  verifiedByMasjidId?: string;
  verifiedByMasjidName?: string;
  paused: boolean;
  isDemo: boolean;
  createdAt: string;
}

export type TaskStatus = "assigned" | "accepted" | "done";

export interface VolunteerTask {
  id: string;
  masjidId: string;
  masjidName: string;
  volunteerId: string;
  helpRequestId?: string;
  campaignId?: string;
  title: string;
  // Minimum privacy-safe view fields only
  recipientFirstName?: string;
  locality: string;
  needCategory?: NeedCategory;
  contactMethod?: string;
  status: TaskStatus;
  dueAt?: string;
  proofPath?: string;
  isDemo: boolean;
  createdAt: string;
}

export type ReportTargetType = "business" | "review" | "masjid" | "announcement" | "campaign";

export interface Report {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
  reason: string;
  note?: string;
  status: "open" | "resolved" | "dismissed";
  createdAt: string;
}

export interface UserBlock {
  blockerId: string;
  blockedUserId: string;
  createdAt: string;
}

export interface Follow {
  userId: string;
  targetType: "masjid" | "campaign";
  targetId: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: "prayer" | "janaza" | "announcement" | "campaign" | "status";
  href?: string;
  read: boolean;
  createdAt: string;
}

export interface BusinessSearchParams {
  query?: string;
  categoryIds?: string[];
  lat: number;
  lng: number;
  radiusKm?: number;
  openNow?: boolean;
  verifiedOnly?: boolean;
  minRating?: number;
  languages?: string[];
  tags?: BusinessTag[];
  sort?: "nearest" | "top_rated" | "newest" | "relevance";
  limit?: number;
  offset?: number;
}

export interface BusinessWithDistance extends Business {
  distanceKm: number;
  isOpenNow: boolean;
  closesSoon: boolean;
  statusLabel: string;
  score: number;
}

export interface MasjidWithDistance extends Masjid {
  distanceKm: number;
  nextJamaat?: { prayer: JamaatPrayerKey; time: string };
}
