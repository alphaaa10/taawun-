"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { repos } from "@/data";
import type {
  Announcement,
  BusinessSearchParams,
  Campaign,
  HelpRequestStatus,
  PledgeStatus,
  Profile,
  ReportTargetType,
  TaskStatus,
  UserRole,
} from "@/domain/types";
import type {
  BusinessDraftInput,
  HelpRequestInput,
  MasjidClaimInputType,
  PledgeInput,
  ReportInput,
  ReviewInput,
  VolunteerInput,
} from "@/data/repositories/helper-types";

export const queryKeys = {
  session: ["session"] as const,
  categories: ["categories"] as const,
  businesses: (params: BusinessSearchParams) => ["businesses", params] as const,
  business: (id: string) => ["business", id] as const,
  myBusinesses: (ownerId?: string) => ["myBusinesses", ownerId] as const,
  pendingBusinesses: ["pendingBusinesses"] as const,
  reviews: (bizId: string) => ["reviews", bizId] as const,
  favorites: (userId?: string) => ["favorites", userId] as const,
  follows: (userId?: string) => ["follows", userId] as const,
  masjids: (lat: number, lng: number) => ["masjids", Math.round(lat * 100), Math.round(lng * 100)] as const,
  masjid: (id: string) => ["masjid", id] as const,
  claims: ["masjidClaims"] as const,
  announcements: (type?: string, masjidId?: string) => ["announcements", type ?? "all", masjidId ?? "all"] as const,
  urgentAnnouncements: (lat: number, lng: number, radiusKm: number) =>
    ["urgentAnnouncements", Math.round(lat * 100), Math.round(lng * 100), radiusKm] as const,
  campaigns: ["campaigns"] as const,
  campaign: (id: string) => ["campaign", id] as const,
  masjidCampaigns: (masjidId: string) => ["masjidCampaigns", masjidId] as const,
  masjidPledges: (masjidId: string) => ["masjidPledges", masjidId] as const,
  myPledges: (userId?: string) => ["myPledges", userId] as const,
  myHelpRequests: (userId?: string) => ["myHelpRequests", userId] as const,
  masjidHelpRequests: (masjidId: string) => ["masjidHelpRequests", masjidId] as const,
  myVolunteer: (userId?: string) => ["myVolunteer", userId] as const,
  masjidVolunteers: (masjidId: string) => ["masjidVolunteers", masjidId] as const,
  myTasks: (volunteerId?: string) => ["myTasks", volunteerId] as const,
  masjidTasks: (masjidId: string) => ["masjidTasks", masjidId] as const,
  reports: ["reports"] as const,
  notifications: (userId?: string) => ["notifications", userId] as const,
};

export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: () => repos.auth.getSession(),
    staleTime: 60_000,
  });
}

export function useSwitchDemoRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (role: UserRole) => repos.auth.switchDemoRole(role),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useSignInDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (role?: UserRole) => repos.auth.signInDemo(role),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.auth.signOut(),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repos.auth.deleteAccount(),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, patch }: { userId: string; patch: Partial<Profile> }) =>
      repos.profile.updateProfile(userId, patch),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.session });
    },
  });
}

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => repos.business.listCategories(),
    staleTime: 5 * 60_000,
  });
}

export function useBusinessSearch(params: BusinessSearchParams) {
  return useQuery({
    queryKey: queryKeys.businesses(params),
    queryFn: () => repos.business.searchBusinesses(params),
  });
}

export function useBusiness(id: string, lat?: number, lng?: number) {
  return useQuery({
    queryKey: queryKeys.business(id),
    queryFn: () => repos.business.getBusinessById(id, lat, lng),
    enabled: Boolean(id),
  });
}

export function useMyBusinesses(ownerId?: string) {
  return useQuery({
    queryKey: queryKeys.myBusinesses(ownerId),
    queryFn: () => repos.business.listMyBusinesses(ownerId!),
    enabled: Boolean(ownerId),
  });
}

export function useCreateBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      ownerId,
      input,
      asDraft,
    }: {
      ownerId: string;
      input: BusinessDraftInput;
      asDraft?: boolean;
    }) => repos.business.createBusiness(ownerId, input, asDraft),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["businesses"] });
      qc.invalidateQueries({ queryKey: ["myBusinesses"] });
      qc.invalidateQueries({ queryKey: queryKeys.pendingBusinesses });
    },
  });
}

export function useUpdateBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ownerId,
      input,
      resubmit,
    }: {
      id: string;
      ownerId: string;
      input: Partial<BusinessDraftInput>;
      resubmit?: boolean;
    }) => repos.business.updateBusiness(id, ownerId, input, resubmit),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.business(vars.id) });
      qc.invalidateQueries({ queryKey: ["businesses"] });
      qc.invalidateQueries({ queryKey: ["myBusinesses"] });
      qc.invalidateQueries({ queryKey: queryKeys.pendingBusinesses });
    },
  });
}

export function useDeleteBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ownerId }: { id: string; ownerId: string }) =>
      repos.business.softDeleteBusiness(id, ownerId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["businesses"] });
      qc.invalidateQueries({ queryKey: ["myBusinesses"] });
    },
  });
}

export function usePendingBusinesses() {
  return useQuery({
    queryKey: queryKeys.pendingBusinesses,
    queryFn: () => repos.business.listPendingBusinesses(),
  });
}

export function useModerateBusiness() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      reason,
    }: {
      id: string;
      decision: "live" | "rejected" | "suspended";
      reason?: string;
    }) => repos.business.moderateBusiness(id, decision, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.pendingBusinesses });
      qc.invalidateQueries({ queryKey: ["businesses"] });
      qc.invalidateQueries({ queryKey: ["myBusinesses"] });
    },
  });
}

export function useReviews(businessId: string) {
  return useQuery({
    queryKey: queryKeys.reviews(businessId),
    queryFn: () => repos.review.listByBusiness(businessId),
    enabled: Boolean(businessId),
  });
}

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      businessId,
      userId,
      userName,
      input,
    }: {
      businessId: string;
      userId: string;
      userName: string;
      input: ReviewInput;
    }) => repos.review.createReview(businessId, userId, userName, input),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.reviews(vars.businessId) });
      qc.invalidateQueries({ queryKey: queryKeys.business(vars.businessId) });
    },
  });
}

export function useReplyReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      reviewId,
      ownerId,
      reply,
    }: {
      reviewId: string;
      ownerId: string;
      reply: string;
      businessId: string;
    }) => repos.review.replyToReview(reviewId, ownerId, reply),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.reviews(vars.businessId) });
    },
  });
}

export function useFavorites(userId?: string) {
  return useQuery({
    queryKey: queryKeys.favorites(userId),
    queryFn: () => repos.profile.getFavorites(userId!),
    enabled: Boolean(userId),
  });
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, businessId }: { userId: string; businessId: string }) =>
      repos.profile.toggleFavorite(userId, businessId),
    onMutate: async ({ userId, businessId }) => {
      await qc.cancelQueries({ queryKey: queryKeys.favorites(userId) });
      const prev = qc.getQueryData<string[]>(queryKeys.favorites(userId)) ?? [];
      const next = prev.includes(businessId)
        ? prev.filter((id) => id !== businessId)
        : [businessId, ...prev];
      qc.setQueryData(queryKeys.favorites(userId), next);
      return { prev };
    },
    onError: (_err, vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKeys.favorites(vars.userId), ctx.prev);
    },
    onSettled: (_d, _e, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.favorites(vars.userId) });
    },
  });
}

export function useFollows(userId?: string) {
  return useQuery({
    queryKey: queryKeys.follows(userId),
    queryFn: () => repos.profile.getFollows(userId!),
    enabled: Boolean(userId),
  });
}

export function useToggleFollow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      targetType,
      targetId,
    }: {
      userId: string;
      targetType: "masjid" | "campaign";
      targetId: string;
    }) => repos.profile.toggleFollow(userId, targetType, targetId),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.follows(vars.userId) });
    },
  });
}

export function useNearbyMasjids(lat: number, lng: number, radiusKm = 50) {
  return useQuery({
    queryKey: queryKeys.masjids(lat, lng),
    queryFn: () => repos.masjid.listNearby(lat, lng, radiusKm),
  });
}

export function useCreateMasjid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof repos.masjid.createMasjid>[0]) =>
      repos.masjid.createMasjid(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["masjids"] });
    },
  });
}

export function useMasjid(id: string, lat?: number, lng?: number) {
  return useQuery({
    queryKey: queryKeys.masjid(id),
    queryFn: () => repos.masjid.getById(id, lat, lng),
    enabled: Boolean(id),
  });
}

export function useClaims() {
  return useQuery({
    queryKey: queryKeys.claims,
    queryFn: () => repos.masjid.listClaims(),
  });
}

export function useSubmitClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      masjidId,
      userId,
      userName,
      input,
    }: {
      masjidId: string;
      userId: string;
      userName: string;
      input: MasjidClaimInputType;
    }) => repos.masjid.submitClaim(masjidId, userId, userName, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.claims }),
  });
}

export function useModerateClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ claimId, decision }: { claimId: string; decision: "approved" | "rejected" }) =>
      repos.masjid.moderateClaim(claimId, decision),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.claims });
      qc.invalidateQueries({ queryKey: ["masjids"] });
      qc.invalidateQueries({ queryKey: ["masjid"] });
    },
  });
}

export function useAnnouncements(filters?: { type?: Announcement["type"]; masjidId?: string }) {
  return useQuery({
    queryKey: queryKeys.announcements(filters?.type, filters?.masjidId),
    queryFn: () => repos.announcement.listLive(filters),
  });
}

export function useUrgentAnnouncements(lat: number, lng: number, radiusKm: number, followedIds: string[]) {
  return useQuery({
    queryKey: queryKeys.urgentAnnouncements(lat, lng, radiusKm),
    queryFn: () => repos.announcement.listUrgentWithinRadius(lat, lng, radiusKm, followedIds),
  });
}

export function useCampaigns() {
  return useQuery({
    queryKey: queryKeys.campaigns,
    queryFn: () => repos.campaign.listLive(),
  });
}

export function usePendingCampaigns(enabled = true) {
  return useQuery({
    queryKey: ["pendingCampaigns"],
    queryFn: () => repos.campaign.listPending(),
    enabled,
  });
}

export function useCampaign(id: string) {
  return useQuery({
    queryKey: queryKeys.campaign(id),
    queryFn: () => repos.campaign.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input: Omit<
        Campaign,
        "id" | "createdAt" | "confirmedAmount" | "updates" | "followerCount" | "isDemo"
      >,
    ) => repos.campaign.createCampaign(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.campaigns });
      qc.invalidateQueries({ queryKey: ["pendingCampaigns"] });
      qc.invalidateQueries({ queryKey: ["masjidCampaigns"] });
    },
  });
}

export function useModerateCampaign() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      decision,
      reason,
    }: {
      id: string;
      decision: "live" | "rejected";
      reason?: string;
    }) => repos.campaign.moderateCampaign(id, decision, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.campaigns });
      qc.invalidateQueries({ queryKey: ["pendingCampaigns"] });
      qc.invalidateQueries({ queryKey: ["masjidCampaigns"] });
    },
  });
}

export function useCreatePledge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      campaignId?: string;
      masjidId: string;
      donorId: string;
      donorName: string;
      input: PledgeInput;
    }) => repos.pledge.createPledge(params),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["masjidPledges"] });
      qc.invalidateQueries({ queryKey: ["myPledges"] });
    },
  });
}

export function useMasjidPledges(masjidId: string) {
  return useQuery({
    queryKey: queryKeys.masjidPledges(masjidId),
    queryFn: () => repos.pledge.listByMasjid(masjidId),
    enabled: Boolean(masjidId),
  });
}

export function useUpdatePledgeStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      pledgeId,
      status,
      confirmedBy,
    }: {
      pledgeId: string;
      status: PledgeStatus;
      confirmedBy: string;
    }) => repos.pledge.updatePledgeStatus(pledgeId, status, confirmedBy),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["masjidPledges"] });
      qc.invalidateQueries({ queryKey: queryKeys.campaigns });
      qc.invalidateQueries({ queryKey: ["campaign"] });
    },
  });
}

export function useMyHelpRequests(userId?: string) {
  return useQuery({
    queryKey: queryKeys.myHelpRequests(userId),
    queryFn: () => repos.helpRequest.listByRequester(userId!),
    enabled: Boolean(userId),
  });
}

export function useMasjidHelpRequests(masjidId: string) {
  return useQuery({
    queryKey: queryKeys.masjidHelpRequests(masjidId),
    queryFn: () => repos.helpRequest.listByMasjid(masjidId),
    enabled: Boolean(masjidId),
  });
}

export function useCreateHelpRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      requesterId,
      requesterFirstName,
      createdById,
      input,
    }: {
      requesterId: string;
      requesterFirstName: string;
      createdById: string;
      input: HelpRequestInput;
    }) => repos.helpRequest.createRequest(requesterId, requesterFirstName, createdById, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myHelpRequests"] });
      qc.invalidateQueries({ queryKey: ["masjidHelpRequests"] });
    },
  });
}

export function useUpdateHelpStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      verifiedBy,
    }: {
      id: string;
      status: HelpRequestStatus;
      verifiedBy?: string;
    }) => repos.helpRequest.updateStatus(id, status, verifiedBy),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myHelpRequests"] });
      qc.invalidateQueries({ queryKey: ["masjidHelpRequests"] });
    },
  });
}

export function useWithdrawHelpRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, requesterId }: { id: string; requesterId: string }) =>
      repos.helpRequest.withdrawAndDelete(id, requesterId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myHelpRequests"] });
      qc.invalidateQueries({ queryKey: ["masjidHelpRequests"] });
    },
  });
}

export function useMyVolunteer(userId?: string) {
  return useQuery({
    queryKey: queryKeys.myVolunteer(userId),
    queryFn: () => repos.volunteer.getByUser(userId!),
    enabled: Boolean(userId),
  });
}

export function useRegisterVolunteer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      userName,
      input,
    }: {
      userId: string;
      userName: string;
      input: VolunteerInput;
    }) => repos.volunteer.register(userId, userName, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myVolunteer"] });
      qc.invalidateQueries({ queryKey: ["masjidVolunteers"] });
    },
  });
}

export function useMyTasks(volunteerId?: string) {
  return useQuery({
    queryKey: queryKeys.myTasks(volunteerId),
    queryFn: () => repos.task.listByVolunteer(volunteerId!),
    enabled: Boolean(volunteerId),
  });
}

export function useUpdateTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      taskId,
      status,
      proofPath,
    }: {
      taskId: string;
      status: TaskStatus;
      proofPath?: string;
    }) => repos.task.updateTaskStatus(taskId, status, proofPath),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["myTasks"] });
      qc.invalidateQueries({ queryKey: ["masjidTasks"] });
    },
  });
}

export function useOpenReports() {
  return useQuery({
    queryKey: queryKeys.reports,
    queryFn: () => repos.report.listOpen(),
  });
}

export function useCreateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      reporterId,
      targetType,
      targetId,
      targetTitle,
      input,
    }: {
      reporterId: string;
      targetType: ReportTargetType;
      targetId: string;
      targetTitle: string;
      input: ReportInput;
    }) => repos.report.createReport(reporterId, targetType, targetId, targetTitle, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.reports }),
  });
}

export function useResolveReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ reportId, status }: { reportId: string; status: "resolved" | "dismissed" }) =>
      repos.report.resolveReport(reportId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.reports }),
  });
}

export function useNotifications(userId?: string) {
  return useQuery({
    queryKey: queryKeys.notifications(userId),
    queryFn: () => repos.notification.listForUser(userId!),
    enabled: Boolean(userId),
  });
}
