import type {
  Announcement,
  AppNotification,
  Business,
  BusinessSearchParams,
  BusinessWithDistance,
  Campaign,
  CampaignUpdate,
  Category,
  Follow,
  HelpRequest,
  HelpRequestStatus,
  JamaatTimeEntry,
  Masjid,
  MasjidClaim,
  MasjidWithDistance,
  Pledge,
  PledgeStatus,
  Profile,
  Report,
  ReportTargetType,
  Review,
  TaskStatus,
  UserRole,
  Volunteer,
  VolunteerTask,
} from "@/domain/types";
import type {
  BusinessDraftInput,
  HelpRequestInput,
  MasjidClaimInputType,
  PledgeInput,
  ReportInput,
  ReviewInput,
  VolunteerInput,
} from "./helper-types";

export interface AuthSession {
  userId: string;
  role: UserRole;
  profile: Profile;
}

export interface AuthRepo {
  getSession(): Promise<AuthSession | null>;
  signInDemo(role?: UserRole): Promise<AuthSession>;
  signInWithGoogle(): Promise<void>;
  signInWithEmailOtp(email: string): Promise<{ sent: boolean }>;
  verifyEmailOtp(email: string, token: string): Promise<AuthSession | null>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  switchDemoRole(role: UserRole): Promise<AuthSession | null>;
}

export interface ProfileRepo {
  getProfile(userId: string): Promise<Profile | null>;
  updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile>;
  getFavorites(userId: string): Promise<string[]>;
  toggleFavorite(userId: string, businessId: string): Promise<string[]>;
  getFollows(userId: string): Promise<Follow[]>;
  toggleFollow(
    userId: string,
    targetType: "masjid" | "campaign",
    targetId: string,
  ): Promise<Follow[]>;
  blockUser(blockerId: string, blockedUserId: string): Promise<void>;
  getBlockedUserIds(blockerId: string): Promise<string[]>;
  listAllProfiles(): Promise<Profile[]>;
  adminSetRole(targetUserId: string, newRole: Profile["role"]): Promise<Profile>;
}

export interface BusinessRepo {
  listCategories(): Promise<Category[]>;
  searchBusinesses(
    params: BusinessSearchParams,
  ): Promise<{ items: BusinessWithDistance[]; total: number }>;
  getBusinessById(id: string, userLat?: number, userLng?: number): Promise<BusinessWithDistance | null>;
  listMyBusinesses(ownerId: string): Promise<Business[]>;
  listPendingBusinesses(): Promise<Business[]>;
  createBusiness(ownerId: string, input: BusinessDraftInput, asDraft?: boolean): Promise<Business>;
  updateBusiness(id: string, ownerId: string, input: Partial<BusinessDraftInput>, resubmit?: boolean): Promise<Business>;
  softDeleteBusiness(id: string, ownerId: string): Promise<void>;
  moderateBusiness(id: string, decision: "live" | "rejected" | "suspended", reason?: string): Promise<Business>;
  checkDuplicateNearby(name: string, lat: number, lng: number, excludeId?: string): Promise<Business | null>;
}

export interface ReviewRepo {
  listByBusiness(businessId: string): Promise<Review[]>;
  createReview(businessId: string, userId: string, userName: string, input: ReviewInput): Promise<Review>;
  replyToReview(reviewId: string, ownerId: string, reply: string): Promise<Review>;
  reportReview(reviewId: string, reporterId: string, reason: string): Promise<Review>;
}

export interface MasjidRepo {
  listNearby(lat: number, lng: number, radiusKm?: number): Promise<MasjidWithDistance[]>;
  getById(id: string, lat?: number, lng?: number): Promise<MasjidWithDistance | null>;
  createMasjid(input: {
    name: string;
    addressText: string;
    locality: string;
    city: string;
    lat: number;
    lng: number;
    facilities: string[];
    phone?: string;
    photoUrl?: string;
    googleMapsUrl?: string;
    showCommitteeContact?: boolean;
    verified?: boolean;
  }): Promise<Masjid>;
  updateMasjid(id: string, patch: Partial<Masjid>): Promise<Masjid>;
  updateJamaatTimes(masjidId: string, entries: Omit<JamaatTimeEntry, "id" | "updatedAt">[]): Promise<Masjid>;
  submitClaim(masjidId: string, userId: string, userName: string, input: MasjidClaimInputType): Promise<MasjidClaim>;
  listClaims(): Promise<MasjidClaim[]>;
  moderateClaim(claimId: string, decision: "approved" | "rejected"): Promise<MasjidClaim>;
}

export interface AnnouncementRepo {
  listLive(filters?: { type?: Announcement["type"]; masjidId?: string }): Promise<Announcement[]>;
  listUrgentWithinRadius(lat: number, lng: number, radiusKm: number, followedMasjidIds: string[]): Promise<Announcement[]>;
  createAnnouncement(input: Omit<Announcement, "id" | "createdAt" | "status" | "isDemo">): Promise<Announcement>;
  removeAnnouncement(id: string): Promise<void>;
}

export interface CampaignRepo {
  listLive(): Promise<Campaign[]>;
  listPending(): Promise<Campaign[]>;
  listAllForMasjid(masjidId: string): Promise<Campaign[]>;
  getById(id: string): Promise<Campaign | null>;
  createCampaign(input: Omit<Campaign, "id" | "createdAt" | "confirmedAmount" | "updates" | "followerCount" | "isDemo">): Promise<Campaign>;
  moderateCampaign(id: string, decision: "live" | "rejected", reason?: string): Promise<Campaign>;
  addUpdate(campaignId: string, authorId: string, body: string, photoPaths: string[]): Promise<CampaignUpdate>;
  updateStatus(campaignId: string, status: Campaign["status"]): Promise<Campaign>;
}

export interface PledgeRepo {
  createPledge(params: {
    campaignId?: string;
    masjidId: string;
    donorId: string;
    donorName: string;
    input: PledgeInput;
  }): Promise<Pledge>;
  listByMasjid(masjidId: string): Promise<Pledge[]>;
  listByUser(userId: string): Promise<Pledge[]>;
  updatePledgeStatus(pledgeId: string, status: PledgeStatus, confirmedBy: string): Promise<Pledge>;
}

export interface HelpRequestRepo {
  createRequest(requesterId: string, requesterFirstName: string, createdById: string, input: HelpRequestInput): Promise<HelpRequest>;
  listByRequester(requesterId: string): Promise<HelpRequest[]>;
  listByMasjid(masjidId: string): Promise<HelpRequest[]>;
  updateStatus(id: string, status: HelpRequestStatus, verifiedBy?: string): Promise<HelpRequest>;
  addNote(id: string, authorId: string, authorRole: "requester" | "masjid_admin" | "moderator", body: string): Promise<HelpRequest>;
  withdrawAndDelete(id: string, requesterId: string): Promise<void>;
}

export interface VolunteerRepo {
  register(userId: string, userName: string, input: VolunteerInput): Promise<Volunteer>;
  getByUser(userId: string): Promise<Volunteer | null>;
  listByMasjid(masjidId: string): Promise<Volunteer[]>;
  updateStatus(volunteerId: string, status: Volunteer["status"], masjidId?: string): Promise<Volunteer>;
  setPaused(volunteerId: string, paused: boolean): Promise<Volunteer>;
}

export interface TaskRepo {
  listByVolunteer(volunteerId: string): Promise<VolunteerTask[]>;
  listByMasjid(masjidId: string): Promise<VolunteerTask[]>;
  assignTask(input: Omit<VolunteerTask, "id" | "createdAt" | "isDemo">): Promise<VolunteerTask>;
  updateTaskStatus(taskId: string, status: TaskStatus, proofPath?: string): Promise<VolunteerTask>;
}

export interface ReportRepo {
  createReport(reporterId: string, targetType: ReportTargetType, targetId: string, targetTitle: string, input: ReportInput): Promise<Report>;
  listOpen(): Promise<Report[]>;
  resolveReport(reportId: string, status: "resolved" | "dismissed"): Promise<Report>;
}

export interface StorageRepo {
  uploadImage(bucket: "business-photos" | "avatars" | "campaign-images" | "verification-docs" | "task-proofs", file: File | string): Promise<{ path: string; url: string }>;
  getSignedUrl(bucket: string, path: string): Promise<string>;
}

export interface NotificationRepo {
  listForUser(userId: string): Promise<AppNotification[]>;
  markRead(id: string): Promise<void>;
  markAllRead(userId: string): Promise<void>;
}

export interface TaawunRepositories {
  auth: AuthRepo;
  profile: ProfileRepo;
  business: BusinessRepo;
  review: ReviewRepo;
  masjid: MasjidRepo;
  announcement: AnnouncementRepo;
  campaign: CampaignRepo;
  pledge: PledgeRepo;
  helpRequest: HelpRequestRepo;
  volunteer: VolunteerRepo;
  task: TaskRepo;
  report: ReportRepo;
  storage: StorageRepo;
  notification: NotificationRepo;
}
