import { APP_CONFIG } from "@/config/app";
import type {
  Announcement,
  Business,
  Campaign,
  Masjid,
  MasjidWithDistance,
  Pledge,
  Profile,
  Report,
  Review,
  UserRole,
  Volunteer,
  VolunteerTask,
} from "@/domain/types";
import type { AuthSession, TaawunRepositories } from "@/data/repositories";
import { haversineDistanceKm } from "@/lib/geo";
import { evaluateOpenNow } from "@/lib/hours";
import { getNextJamaatFromTable } from "@/lib/prayer";
import { searchAndRankBusinesses } from "@/lib/ranking";
import { slugify } from "@/lib/format";
import { MOCK_USER_IDS } from "./seed";
import { getMockState, persistMockState, withMockLatency } from "./store";

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function getProfileForRole(role: UserRole): string {
  switch (role) {
    case "business_owner":
      return MOCK_USER_IDS.businessOwner;
    case "volunteer":
      return MOCK_USER_IDS.volunteer;
    case "masjid_admin":
      return MOCK_USER_IDS.masjidAdmin;
    case "moderator":
    case "admin":
      return MOCK_USER_IDS.moderator;
    default:
      return MOCK_USER_IDS.demoUser;
  }
}

export function createMockRepositories(): TaawunRepositories {
  return {
    auth: {
      async getSession(): Promise<AuthSession | null> {
        return withMockLatency(() => {
          const db = getMockState();
          if (!db.currentUserId || db.currentRole === "guest") return null;
          const profile = db.profiles.find((p) => p.id === db.currentUserId);
          if (!profile) return null;
          return { userId: profile.id, role: db.currentRole, profile };
        });
      },
      async signInDemo(role: UserRole = "user"): Promise<AuthSession> {
        return withMockLatency(() => {
          const db = getMockState();
          const targetId = getProfileForRole(role);
          const profile = db.profiles.find((p) => p.id === targetId) ?? db.profiles[0]!;
          db.currentUserId = profile.id;
          db.currentRole = role === "guest" ? "user" : role;
          persistMockState();
          return { userId: profile.id, role: db.currentRole, profile };
        });
      },
      async signInWithGoogle() {
        await withMockLatency(() => {
          const db = getMockState();
          db.currentUserId = MOCK_USER_IDS.demoUser;
          db.currentRole = "user";
          persistMockState();
        });
      },
      async signInWithEmailOtp(_email: string) {
        return withMockLatency(() => ({ sent: true }));
      },
      async verifyEmailOtp(_email: string, _token: string) {
        return withMockLatency(() => {
          const db = getMockState();
          const profile = db.profiles.find((p) => p.id === MOCK_USER_IDS.demoUser) ?? db.profiles[0]!;
          db.currentUserId = profile.id;
          db.currentRole = "user";
          persistMockState();
          return { userId: profile.id, role: "user" as const, profile };
        });
      },
      async signOut() {
        return withMockLatency(() => {
          const db = getMockState();
          db.currentUserId = null;
          db.currentRole = "guest";
          persistMockState();
        });
      },
      async deleteAccount() {
        return withMockLatency(() => {
          const db = getMockState();
          const uidDel = db.currentUserId;
          if (!uidDel) return;
          db.businesses = db.businesses.map((b) =>
            b.ownerId === uidDel ? { ...b, deletedAt: new Date().toISOString() } : b,
          );
          db.helpRequests = db.helpRequests.filter((h) => h.requesterId !== uidDel);
          db.currentUserId = null;
          db.currentRole = "guest";
          persistMockState();
        });
      },
      async switchDemoRole(role: UserRole): Promise<AuthSession | null> {
        return withMockLatency(() => {
          const db = getMockState();
          if (role === "guest") {
            db.currentUserId = null;
            db.currentRole = "guest";
            persistMockState();
            return null;
          }
          const targetId = getProfileForRole(role);
          const profile = db.profiles.find((p) => p.id === targetId) ?? db.profiles[0]!;
          db.currentUserId = profile.id;
          db.currentRole = role;
          persistMockState();
          return { userId: profile.id, role, profile };
        });
      },
    },

    profile: {
      async getProfile(userId: string) {
        return withMockLatency(() => {
          const db = getMockState();
          return db.profiles.find((p) => p.id === userId) ?? null;
        });
      },
      async updateProfile(userId: string, patch: Partial<Profile>) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.profiles.findIndex((p) => p.id === userId);
          if (idx === -1) throw new Error("Profile not found");
          const current = db.profiles[idx]!;
          // Hard rule: users can never escalate their own role
          const safePatch = { ...patch };
          delete safePatch.role;
          const updated: Profile = { ...current, ...safePatch };
          db.profiles[idx] = updated;
          persistMockState();
          return updated;
        });
      },
      async getFavorites(userId: string) {
        return withMockLatency(() => {
          const db = getMockState();
          return [...(db.favorites[userId] ?? [])];
        });
      },
      async toggleFavorite(userId: string, businessId: string) {
        return withMockLatency(() => {
          const db = getMockState();
          const list = db.favorites[userId] ?? [];
          const next = list.includes(businessId)
            ? list.filter((id) => id !== businessId)
            : [businessId, ...list];
          db.favorites[userId] = next;
          persistMockState();
          return [...next];
        });
      },
      async getFollows(userId: string) {
        return withMockLatency(() => {
          const db = getMockState();
          return db.follows.filter((f) => f.userId === userId);
        });
      },
      async toggleFollow(userId, targetType, targetId) {
        return withMockLatency(() => {
          const db = getMockState();
          const exists = db.follows.some(
            (f) => f.userId === userId && f.targetType === targetType && f.targetId === targetId,
          );
          if (exists) {
            db.follows = db.follows.filter(
              (f) => !(f.userId === userId && f.targetType === targetType && f.targetId === targetId),
            );
          } else {
            db.follows.push({
              userId,
              targetType,
              targetId,
              createdAt: new Date().toISOString(),
            });
          }
          persistMockState();
          return db.follows.filter((f) => f.userId === userId);
        });
      },
      async blockUser(blockerId: string, blockedUserId: string) {
        return withMockLatency(() => {
          const db = getMockState();
          if (!db.blocks.some((b) => b.blockerId === blockerId && b.blockedUserId === blockedUserId)) {
            db.blocks.push({ blockerId, blockedUserId, createdAt: new Date().toISOString() });
            persistMockState();
          }
        });
      },
      async getBlockedUserIds(blockerId: string) {
        return withMockLatency(() =>
          getMockState()
            .blocks.filter((b) => b.blockerId === blockerId)
            .map((b) => b.blockedUserId),
        );
      },
      async listAllProfiles() {
        return withMockLatency(() => [...getMockState().profiles]);
      },
      async adminSetRole(targetUserId: string, newRole: Profile["role"]) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.profiles.findIndex((p) => p.id === targetUserId);
          if (idx === -1) throw new Error("Profile not found");
          const updated: Profile = { ...db.profiles[idx]!, role: newRole };
          db.profiles[idx] = updated;
          persistMockState();
          return updated;
        });
      },
    },

    business: {
      async listCategories() {
        return withMockLatency(() =>
          [...getMockState().categories].sort((a, b) => a.sort - b.sort),
        );
      },
      async searchBusinesses(params) {
        return withMockLatency(() => {
          const db = getMockState();
          return searchAndRankBusinesses(db.businesses, db.categories, params, new Date());
        });
      },
      async getBusinessById(id, userLat = APP_CONFIG.defaultLat, userLng = APP_CONFIG.defaultLng) {
        return withMockLatency(() => {
          const db = getMockState();
          const biz = db.businesses.find((b) => b.id === id && !b.deletedAt);
          if (!biz) return null;
          const openState = evaluateOpenNow(biz.hours, new Date());
          const distanceKm = haversineDistanceKm(userLat, userLng, biz.lat, biz.lng);
          return {
            ...biz,
            distanceKm,
            isOpenNow: openState.isOpen,
            closesSoon: openState.closesSoon,
            statusLabel: openState.statusLabel,
            score: 1,
          };
        });
      },
      async listMyBusinesses(ownerId: string) {
        return withMockLatency(() =>
          getMockState().businesses.filter((b) => b.ownerId === ownerId && !b.deletedAt),
        );
      },
      async listPendingBusinesses() {
        return withMockLatency(() =>
          getMockState().businesses.filter((b) => b.status === "pending" && !b.deletedAt),
        );
      },
      async createBusiness(ownerId, input, asDraft = false) {
        return withMockLatency(() => {
          const db = getMockState();
          const existingCount = db.businesses.filter((b) => b.ownerId === ownerId && !b.deletedAt).length;
          if (existingCount >= APP_CONFIG.maxBusinessesPerUser) {
            throw new Error(`You can list up to ${APP_CONFIG.maxBusinessesPerUser} businesses.`);
          }
          const nowIso = new Date().toISOString();
          const status: Business["status"] = asDraft
            ? "draft"
            : db.autoApproveSubmissions
              ? "live"
              : "pending";
          const created: Business = {
            id: uid("biz"),
            ownerId,
            name: input.name,
            slug: slugify(input.name),
            description: input.description,
            categoryIds: input.categoryIds,
            phone: input.phone,
            whatsapp: input.whatsappSameAsPhone ? input.phone : input.whatsapp || undefined,
            showPhone: input.showPhone,
            showWhatsapp: input.showWhatsapp,
            email: input.email || undefined,
            website: input.website || undefined,
            googleMapsUrl: input.googleMapsUrl || undefined,
            instagram: input.instagram || undefined,
            addressText: input.addressText,
            landmark: input.landmark || undefined,
            locality: input.locality,
            city: input.city || APP_CONFIG.defaultCity,
            lat: input.lat,
            lng: input.lng,
            hours: input.hours,
            is24h: input.hours.mode === "24h",
            languages: input.languages,
            tags: input.tags,
            halalVerified: false,
            logoUrl: input.logoUrl,
            photos: input.photos,
            status,
            verifiedAt: status === "live" ? nowIso : undefined,
            verifiedBy: status === "live" ? MOCK_USER_IDS.moderator : undefined,
            avgRating: 0,
            reviewCount: 0,
            isDemo: true,
            deletedAt: null,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          db.businesses.unshift(created);
          persistMockState();
          return created;
        });
      },
      async updateBusiness(id, ownerId, input, resubmit = false) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.businesses.findIndex((b) => b.id === id && b.ownerId === ownerId);
          if (idx === -1) throw new Error("Business not found");
          const curr = db.businesses[idx]!;
          const updated: Business = {
            ...curr,
            ...(input.name !== undefined ? { name: input.name, slug: slugify(input.name) } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.categoryIds !== undefined ? { categoryIds: input.categoryIds } : {}),
            ...(input.phone !== undefined ? { phone: input.phone } : {}),
            ...(input.googleMapsUrl !== undefined ? { googleMapsUrl: input.googleMapsUrl || undefined } : {}),
            ...(input.showPhone !== undefined ? { showPhone: input.showPhone } : {}),
            ...(input.showWhatsapp !== undefined ? { showWhatsapp: input.showWhatsapp } : {}),
            ...(input.addressText !== undefined ? { addressText: input.addressText } : {}),
            ...(input.landmark !== undefined ? { landmark: input.landmark } : {}),
            ...(input.locality !== undefined ? { locality: input.locality } : {}),
            ...(input.lat !== undefined ? { lat: input.lat } : {}),
            ...(input.lng !== undefined ? { lng: input.lng } : {}),
            ...(input.hours !== undefined ? { hours: input.hours, is24h: input.hours.mode === "24h" } : {}),
            ...(input.languages !== undefined ? { languages: input.languages } : {}),
            ...(input.tags !== undefined ? { tags: input.tags } : {}),
            ...(input.logoUrl !== undefined ? { logoUrl: input.logoUrl } : {}),
            ...(input.photos !== undefined ? { photos: input.photos } : {}),
            status: resubmit
              ? db.autoApproveSubmissions
                ? "live"
                : "pending"
              : curr.status,
            rejectionReason: resubmit ? undefined : curr.rejectionReason,
            updatedAt: new Date().toISOString(),
          };
          db.businesses[idx] = updated;
          persistMockState();
          return updated;
        });
      },
      async softDeleteBusiness(id, ownerId) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.businesses.findIndex((b) => b.id === id && b.ownerId === ownerId);
          if (idx === -1) throw new Error("Business not found");
          db.businesses[idx] = { ...db.businesses[idx]!, deletedAt: new Date().toISOString() };
          persistMockState();
        });
      },
      async moderateBusiness(id, decision, reason) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.businesses.findIndex((b) => b.id === id);
          if (idx === -1) throw new Error("Business not found");
          const curr = db.businesses[idx]!;
          const nowIso = new Date().toISOString();
          const updated: Business = {
            ...curr,
            status: decision,
            rejectionReason: decision === "rejected" || decision === "suspended" ? reason : undefined,
            verifiedAt: decision === "live" ? nowIso : curr.verifiedAt,
            verifiedBy: decision === "live" ? MOCK_USER_IDS.moderator : curr.verifiedBy,
            updatedAt: nowIso,
          };
          db.businesses[idx] = updated;
          persistMockState();
          return updated;
        });
      },
      async checkDuplicateNearby(name, lat, lng, excludeId) {
        return withMockLatency(() => {
          const db = getMockState();
          const norm = name.trim().toLowerCase();
          if (norm.length < 3) return null;
          for (const b of db.businesses) {
            if (b.deletedAt || b.id === excludeId) continue;
            const dMeters = haversineDistanceKm(lat, lng, b.lat, b.lng) * 1000;
            if (
              dMeters <= APP_CONFIG.duplicateWarningDistanceM &&
              (b.name.toLowerCase().includes(norm) || norm.includes(b.name.toLowerCase()))
            ) {
              return b;
            }
          }
          return null;
        });
      },
    },

    review: {
      async listByBusiness(businessId: string) {
        return withMockLatency(() =>
          getMockState()
            .reviews.filter((r) => r.businessId === businessId && r.status === "visible")
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        );
      },
      async createReview(businessId, userId, userName, input) {
        return withMockLatency(() => {
          const db = getMockState();
          const biz = db.businesses.find((b) => b.id === businessId);
          if (!biz) throw new Error("Business not found");
          if (biz.ownerId === userId) {
            throw new Error("You cannot review your own business.");
          }
          const already = db.reviews.find((r) => r.businessId === businessId && r.userId === userId);
          if (already) {
            throw new Error("You have already reviewed this business.");
          }
          const rev: Review = {
            id: uid("rev"),
            businessId,
            userId,
            userName,
            rating: input.rating,
            body: input.body,
            status: "visible",
            reportCount: 0,
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.reviews.unshift(rev);
          const visible = db.reviews.filter((r) => r.businessId === businessId && r.status === "visible");
          biz.reviewCount = visible.length;
          biz.avgRating =
            Math.round((visible.reduce((acc, r) => acc + r.rating, 0) / visible.length) * 10) / 10;
          persistMockState();
          return rev;
        });
      },
      async replyToReview(reviewId, ownerId, reply) {
        return withMockLatency(() => {
          const db = getMockState();
          const rev = db.reviews.find((r) => r.id === reviewId);
          if (!rev) throw new Error("Review not found");
          const biz = db.businesses.find((b) => b.id === rev.businessId);
          if (!biz || biz.ownerId !== ownerId) {
            throw new Error("Only the business owner can reply.");
          }
          rev.ownerReply = reply.trim();
          rev.ownerReplyAt = new Date().toISOString();
          persistMockState();
          return rev;
        });
      },
      async reportReview(reviewId, reporterId, reason) {
        return withMockLatency(() => {
          const db = getMockState();
          const rev = db.reviews.find((r) => r.id === reviewId);
          if (!rev) throw new Error("Review not found");
          rev.reportCount += 1;
          if (rev.reportCount >= APP_CONFIG.reportHideThreshold) {
            rev.status = "hidden";
          }
          db.reports.unshift({
            id: uid("rep"),
            reporterId,
            targetType: "review",
            targetId: reviewId,
            targetTitle: `Review on ${rev.businessId}`,
            reason,
            status: "open",
            createdAt: new Date().toISOString(),
          });
          persistMockState();
          return rev;
        });
      },
    },

    masjid: {
      async listNearby(lat, lng, radiusKm = 50): Promise<MasjidWithDistance[]> {
        return withMockLatency(() => {
          const db = getMockState();
          const now = new Date();
          return db.masjids
            .filter((m) => m.verified)
            .map((m) => ({
              ...m,
              distanceKm: haversineDistanceKm(lat, lng, m.lat, m.lng),
              nextJamaat: getNextJamaatFromTable(m.jamaatTimes, now),
            }))
            .filter((m) => m.distanceKm <= radiusKm)
            .sort((a, b) => a.distanceKm - b.distanceKm);
        });
      },
      async getById(id, lat = APP_CONFIG.defaultLat, lng = APP_CONFIG.defaultLng) {
        return withMockLatency(() => {
          const m = getMockState().masjids.find((x) => x.id === id);
          if (!m) return null;
          return {
            ...m,
            distanceKm: haversineDistanceKm(lat, lng, m.lat, m.lng),
            nextJamaat: getNextJamaatFromTable(m.jamaatTimes, new Date()),
          };
        });
      },
      async createMasjid(input) {
        return withMockLatency(() => {
          const db = getMockState();
          const now = new Date().toISOString();
          const id = uid("masjid");
          const created: Masjid = {
            id,
            name: input.name,
            slug: `${slugify(input.name)}-${Date.now().toString(36).slice(-4)}`,
            addressText: input.addressText,
            googleMapsUrl: input.googleMapsUrl || undefined,
            locality: input.locality,
            city: input.city,
            lat: input.lat,
            lng: input.lng,
            phones: input.phone ? [input.phone] : [],
            showCommitteeContact: Boolean(input.showCommitteeContact && input.phone),
            facilities: input.facilities as Masjid["facilities"],
            photoUrl: input.photoUrl || undefined,
            verified: Boolean(input.verified),
            donationInfo: {},
            jamaatTimes: [],
            adminUserIds: [],
            followerCount: 0,
            isDemo: true,
            createdAt: now,
            updatedAt: now,
          };
          db.masjids.unshift(created);
          persistMockState();
          return created;
        });
      },
      async updateMasjid(id, patch) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.masjids.findIndex((m) => m.id === id);
          if (idx === -1) throw new Error("Masjid not found");
          const updated: Masjid = { ...db.masjids[idx]!, ...patch, updatedAt: new Date().toISOString() };
          db.masjids[idx] = updated;
          persistMockState();
          return updated;
        });
      },
      async updateJamaatTimes(masjidId, entries) {
        return withMockLatency(() => {
          const db = getMockState();
          const idx = db.masjids.findIndex((m) => m.id === masjidId);
          if (idx === -1) throw new Error("Masjid not found");
          const nowIso = new Date().toISOString();
          const m = db.masjids[idx]!;
          m.jamaatTimes = entries.map((e) => ({
            ...e,
            id: `${masjidId}-${e.prayer}`,
            updatedAt: nowIso,
          }));
          m.updatedAt = nowIso;
          persistMockState();
          return m;
        });
      },
      async submitClaim(masjidId, userId, userName, input) {
        return withMockLatency(() => {
          const db = getMockState();
          const masjid = db.masjids.find((m) => m.id === masjidId);
          if (!masjid) throw new Error("Masjid not found");
          const claim = {
            id: uid("claim"),
            masjidId,
            masjidName: masjid.name,
            userId,
            userName,
            roleTitle: input.roleTitle,
            phone: input.phone,
            note: input.note,
            proofUrl: input.proofUrl,
            status: (db.autoApproveSubmissions ? "approved" : "pending") as "approved" | "pending",
            createdAt: new Date().toISOString(),
          };
          db.masjidClaims.unshift(claim);
          if (claim.status === "approved" && !masjid.adminUserIds.includes(userId)) {
            masjid.adminUserIds.push(userId);
          }
          persistMockState();
          return claim;
        });
      },
      async listClaims() {
        return withMockLatency(() => [...getMockState().masjidClaims]);
      },
      async moderateClaim(claimId, decision) {
        return withMockLatency(() => {
          const db = getMockState();
          const claim = db.masjidClaims.find((c) => c.id === claimId);
          if (!claim) throw new Error("Claim not found");
          claim.status = decision;
          if (decision === "approved") {
            const m = db.masjids.find((x) => x.id === claim.masjidId);
            if (m && !m.adminUserIds.includes(claim.userId)) {
              m.adminUserIds.push(claim.userId);
            }
          }
          persistMockState();
          return claim;
        });
      },
    },

    announcement: {
      async listLive(filters) {
        return withMockLatency(() => {
          const nowMs = Date.now();
          return getMockState()
            .announcements.filter((a) => {
              if (a.status !== "live") return false;
              if (new Date(a.expiresAt).getTime() <= nowMs) return false;
              if (filters?.type && a.type !== filters.type) return false;
              if (filters?.masjidId && a.masjidId !== filters.masjidId) return false;
              return true;
            })
            .sort((a, b) => {
              if (a.type === "janaza" && b.type !== "janaza") return -1;
              if (b.type === "janaza" && a.type !== "janaza") return 1;
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        });
      },
      async listUrgentWithinRadius(lat, lng, radiusKm, followedMasjidIds) {
        return withMockLatency(() => {
          const nowMs = Date.now();
          return getMockState().announcements.filter((a) => {
            if (a.status !== "live") return false;
            if (a.type !== "janaza" && a.type !== "urgent") return false;
            if (new Date(a.expiresAt).getTime() <= nowMs) return false;
            const d = haversineDistanceKm(lat, lng, a.lat, a.lng);
            return d <= radiusKm || followedMasjidIds.includes(a.masjidId);
          });
        });
      },
      async createAnnouncement(input) {
        return withMockLatency(() => {
          const db = getMockState();
          const created: Announcement = {
            ...input,
            id: uid("ann"),
            status: "live",
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.announcements.unshift(created);
          persistMockState();
          return created;
        });
      },
      async removeAnnouncement(id) {
        return withMockLatency(() => {
          const db = getMockState();
          const ann = db.announcements.find((a) => a.id === id);
          if (ann) {
            ann.status = "removed";
            persistMockState();
          }
        });
      },
    },

    campaign: {
      async listLive() {
        return withMockLatency(() =>
          getMockState()
            .campaigns.filter((c) => c.status === "live" || c.status === "completed")
            .sort((a, b) => {
              if (a.urgency === "urgent" && b.urgency !== "urgent") return -1;
              if (b.urgency === "urgent" && a.urgency !== "urgent") return 1;
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            }),
        );
      },
      async listPending() {
        return withMockLatency(() =>
          getMockState()
            .campaigns.filter((c) => c.status === "pending")
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        );
      },
      async listAllForMasjid(masjidId) {
        return withMockLatency(() =>
          getMockState().campaigns.filter((c) => c.masjidId === masjidId),
        );
      },
      async getById(id) {
        return withMockLatency(() =>
          getMockState().campaigns.find((c) => c.id === id) ?? null,
        );
      },
      async createCampaign(input) {
        return withMockLatency(() => {
          const db = getMockState();
          const created: Campaign = {
            ...input,
            id: uid("camp"),
            confirmedAmount: 0,
            updates: [],
            followerCount: 0,
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.campaigns.unshift(created);
          persistMockState();
          return created;
        });
      },
      async moderateCampaign(id, decision, reason) {
        return withMockLatency(() => {
          const db = getMockState();
          const camp = db.campaigns.find((c) => c.id === id);
          if (!camp) throw new Error("Campaign not found");
          camp.status = decision;
          camp.rejectionReason = decision === "rejected" ? reason ?? undefined : undefined;
          persistMockState();
          return camp;
        });
      },
      async addUpdate(campaignId, authorId, body, photoPaths) {
        return withMockLatency(() => {
          const db = getMockState();
          const camp = db.campaigns.find((c) => c.id === campaignId);
          if (!camp) throw new Error("Campaign not found");
          const upd = {
            id: uid("upd"),
            campaignId,
            authorId,
            body,
            photoPaths,
            createdAt: new Date().toISOString(),
          };
          camp.updates.unshift(upd);
          persistMockState();
          return upd;
        });
      },
      async updateStatus(campaignId, status) {
        return withMockLatency(() => {
          const db = getMockState();
          const camp = db.campaigns.find((c) => c.id === campaignId);
          if (!camp) throw new Error("Campaign not found");
          camp.status = status;
          persistMockState();
          return camp;
        });
      },
    },

    pledge: {
      async createPledge({ campaignId, masjidId, donorId, donorName, input }) {
        return withMockLatency(() => {
          const db = getMockState();
          const masjid = db.masjids.find((m) => m.id === masjidId);
          const camp = campaignId ? db.campaigns.find((c) => c.id === campaignId) : undefined;
          const pledge: Pledge = {
            id: uid("plg"),
            campaignId,
            campaignTitle: camp?.title,
            masjidId,
            masjidName: masjid?.name ?? "Verified Masjid",
            donorId,
            donorName: input.isAnonymous ? "Anonymous" : donorName,
            amount: input.amount,
            mode: input.mode,
            isAnonymous: input.isAnonymous,
            note: input.note,
            status: "reported",
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.pledges.unshift(pledge);
          persistMockState();
          return pledge;
        });
      },
      async listByMasjid(masjidId) {
        return withMockLatency(() =>
          getMockState().pledges.filter((p) => p.masjidId === masjidId),
        );
      },
      async listByUser(userId) {
        return withMockLatency(() =>
          getMockState().pledges.filter((p) => p.donorId === userId),
        );
      },
      async updatePledgeStatus(pledgeId, status, confirmedBy) {
        return withMockLatency(() => {
          const db = getMockState();
          const p = db.pledges.find((x) => x.id === pledgeId);
          if (!p) throw new Error("Pledge not found");
          const prevStatus = p.status;
          p.status = status;
          if (status === "confirmed") {
            p.confirmedBy = confirmedBy;
            p.confirmedAt = new Date().toISOString();
          }
          // Keep campaign confirmed_amount strictly synced with confirmed pledges
          if (p.campaignId) {
            const camp = db.campaigns.find((c) => c.id === p.campaignId);
            if (camp) {
              if (prevStatus !== "confirmed" && status === "confirmed") {
                camp.confirmedAmount += p.amount;
              } else if (prevStatus === "confirmed" && status !== "confirmed") {
                camp.confirmedAmount = Math.max(0, camp.confirmedAmount - p.amount);
              }
            }
          }
          persistMockState();
          return p;
        });
      },
    },

    helpRequest: {
      async createRequest(requesterId, requesterFirstName, createdById, input) {
        return withMockLatency(() => {
          const db = getMockState();
          const masjid = db.masjids.find((m) => m.id === input.assignedMasjidId);
          const nowIso = new Date().toISOString();
          const req = {
            id: uid("help"),
            requesterId,
            requesterFirstName,
            createdById,
            needCategory: input.needCategory,
            householdSize: input.householdSize,
            description: input.description,
            locality: input.locality,
            approxLat: input.approxLat,
            approxLng: input.approxLng,
            contactPhone: input.contactPhone,
            contactWhatsapp: input.contactWhatsapp || undefined,
            assignedMasjidId: input.assignedMasjidId,
            assignedMasjidName: masjid?.name ?? "Assigned Masjid",
            consentAt: nowIso,
            status: "submitted" as const,
            notes: [],
            withdrawnAt: null,
            isDemo: true,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          db.helpRequests.unshift(req);
          persistMockState();
          return req;
        });
      },
      async listByRequester(requesterId) {
        return withMockLatency(() =>
          getMockState().helpRequests.filter((r) => r.requesterId === requesterId && !r.withdrawnAt),
        );
      },
      async listByMasjid(masjidId) {
        return withMockLatency(() =>
          getMockState().helpRequests.filter((r) => r.assignedMasjidId === masjidId && !r.withdrawnAt),
        );
      },
      async updateStatus(id, status, verifiedBy) {
        return withMockLatency(() => {
          const db = getMockState();
          const r = db.helpRequests.find((x) => x.id === id);
          if (!r) throw new Error("Help request not found");
          r.status = status;
          if (verifiedBy) r.verifiedBy = verifiedBy;
          r.updatedAt = new Date().toISOString();
          persistMockState();
          return r;
        });
      },
      async addNote(id, authorId, authorRole, body) {
        return withMockLatency(() => {
          const db = getMockState();
          const r = db.helpRequests.find((x) => x.id === id);
          if (!r) throw new Error("Help request not found");
          r.notes.push({
            id: uid("hnote"),
            requestId: id,
            authorId,
            authorRole,
            body: body.trim(),
            createdAt: new Date().toISOString(),
          });
          r.updatedAt = new Date().toISOString();
          persistMockState();
          return r;
        });
      },
      async withdrawAndDelete(id, requesterId) {
        return withMockLatency(() => {
          const db = getMockState();
          db.helpRequests = db.helpRequests.filter(
            (r) => !(r.id === id && r.requesterId === requesterId),
          );
          persistMockState();
        });
      },
    },

    volunteer: {
      async register(userId, userName, input) {
        return withMockLatency(() => {
          const db = getMockState();
          const existing = db.volunteers.find((v) => v.userId === userId);
          const masjid = db.masjids.find((m) => m.id === input.masjidId);
          if (existing) {
            existing.skills = input.skills;
            existing.areas = input.areas;
            existing.availability = { days: input.days, slots: input.slots };
            existing.hasVehicle = input.hasVehicle;
            existing.phone = input.phone;
            existing.verifiedByMasjidId = input.masjidId;
            existing.verifiedByMasjidName = masjid?.name;
            persistMockState();
            return existing;
          }
          const vol: Volunteer = {
            id: uid("vol"),
            userId,
            userName,
            skills: input.skills,
            areas: input.areas,
            availability: { days: input.days, slots: input.slots },
            hasVehicle: input.hasVehicle,
            phone: input.phone,
            status: db.autoApproveSubmissions ? "verified" : "pending",
            verifiedByMasjidId: input.masjidId,
            verifiedByMasjidName: masjid?.name,
            paused: false,
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.volunteers.unshift(vol);
          persistMockState();
          return vol;
        });
      },
      async getByUser(userId) {
        return withMockLatency(() =>
          getMockState().volunteers.find((v) => v.userId === userId) ?? null,
        );
      },
      async listByMasjid(masjidId) {
        return withMockLatency(() =>
          getMockState().volunteers.filter((v) => v.verifiedByMasjidId === masjidId),
        );
      },
      async updateStatus(volunteerId, status, masjidId) {
        return withMockLatency(() => {
          const db = getMockState();
          const vol = db.volunteers.find((v) => v.id === volunteerId);
          if (!vol) throw new Error("Volunteer not found");
          vol.status = status;
          if (masjidId) vol.verifiedByMasjidId = masjidId;
          persistMockState();
          return vol;
        });
      },
      async setPaused(volunteerId, paused) {
        return withMockLatency(() => {
          const db = getMockState();
          const vol = db.volunteers.find((v) => v.id === volunteerId);
          if (!vol) throw new Error("Volunteer not found");
          vol.paused = paused;
          persistMockState();
          return vol;
        });
      },
    },

    task: {
      async listByVolunteer(volunteerId) {
        return withMockLatency(() =>
          getMockState().tasks.filter((t) => t.volunteerId === volunteerId),
        );
      },
      async listByMasjid(masjidId) {
        return withMockLatency(() =>
          getMockState().tasks.filter((t) => t.masjidId === masjidId),
        );
      },
      async assignTask(input) {
        return withMockLatency(() => {
          const db = getMockState();
          const task: VolunteerTask = {
            ...input,
            id: uid("task"),
            isDemo: true,
            createdAt: new Date().toISOString(),
          };
          db.tasks.unshift(task);
          persistMockState();
          return task;
        });
      },
      async updateTaskStatus(taskId, status, proofPath) {
        return withMockLatency(() => {
          const db = getMockState();
          const task = db.tasks.find((t) => t.id === taskId);
          if (!task) throw new Error("Task not found");
          task.status = status;
          if (proofPath) task.proofPath = proofPath;
          persistMockState();
          return task;
        });
      },
    },

    report: {
      async createReport(reporterId, targetType, targetId, targetTitle, input) {
        return withMockLatency(() => {
          const db = getMockState();
          const report: Report = {
            id: uid("rep"),
            reporterId,
            targetType,
            targetId,
            targetTitle,
            reason: input.reason,
            note: input.note,
            status: "open",
            createdAt: new Date().toISOString(),
          };
          db.reports.unshift(report);
          persistMockState();
          return report;
        });
      },
      async listOpen() {
        return withMockLatency(() =>
          getMockState().reports.filter((r) => r.status === "open"),
        );
      },
      async resolveReport(reportId, status) {
        return withMockLatency(() => {
          const db = getMockState();
          const rep = db.reports.find((r) => r.id === reportId);
          if (!rep) throw new Error("Report not found");
          rep.status = status;
          persistMockState();
          return rep;
        });
      },
    },

    storage: {
      async uploadImage(bucket, file) {
        return withMockLatency(() => {
          if (typeof file === "string") {
            return { path: `${bucket}/demo-${Date.now()}.webp`, url: file };
          }
          const url = URL.createObjectURL(file);
          return { path: `${bucket}/${uid("img")}.webp`, url };
        });
      },
      async getSignedUrl(_bucket, path) {
        return withMockLatency(() => path);
      },
    },

    notification: {
      async listForUser(userId) {
        return withMockLatency(() =>
          getMockState().notifications.filter((n) => n.userId === userId),
        );
      },
      async markRead(id) {
        return withMockLatency(() => {
          const db = getMockState();
          const n = db.notifications.find((x) => x.id === id);
          if (n) {
            n.read = true;
            persistMockState();
          }
        });
      },
      async markAllRead(userId) {
        return withMockLatency(() => {
          const db = getMockState();
          for (const n of db.notifications) {
            if (n.userId === userId) n.read = true;
          }
          persistMockState();
        });
      },
    },
  };
}
