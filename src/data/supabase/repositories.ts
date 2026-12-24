import { APP_CONFIG } from "@/config/app";
import type {
  Announcement,
  AppNotification,
  Business,
  BusinessWithDistance,
  Campaign,
  Category,
  DonationInfo,
  Follow,
  HelpRequest,
  JamaatTimeEntry,
  Masjid,
  MasjidClaim,
  MasjidWithDistance,
  Pledge,
  Profile,
  Report,
  Review,
  UserRole,
  Volunteer,
  VolunteerTask,
  WeeklyHours,
} from "@/domain/types";
import type { AuthSession, TaawunRepositories } from "@/data/repositories";
import { slugify } from "@/lib/format";
import { haversineDistanceKm } from "@/lib/geo";
import { createPresetHours, evaluateOpenNow } from "@/lib/hours";
import { getNextJamaatFromTable } from "@/lib/prayer";
import { getSupabaseBrowserClient } from "./client";
import { withRetry } from "./errors";

type Row = Record<string, unknown>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function dataUrlToBlob(dataUrl: string): Blob {
  const [header = "", base64 = ""] = dataUrl.split(",");
  const mimeMatch = /data:([^;]+)/.exec(header);
  const mime = mimeMatch?.[1] || "image/webp";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

const defaultNotifPrefs = {
  prayerReminders: {
    fajr: { enabled: true, minutesBefore: 10 },
    dhuhr: { enabled: false, minutesBefore: 10 },
    asr: { enabled: false, minutesBefore: 10 },
    maghrib: { enabled: true, minutesBefore: 5 },
    isha: { enabled: false, minutesBefore: 10 },
  },
  janazaAlerts: true,
  janazaRadiusKm: 10 as const,
  masjidAnnouncements: true,
  campaignUpdates: true,
};

function mapProfile(row: Row, email = ""): Profile {
  const roleRaw = String(row.role ?? "user") as Profile["role"];
  return {
    id: String(row.id),
    displayName: String(row.display_name ?? ""),
    email,
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    phone: row.phone ? String(row.phone) : undefined,
    areaText: String(row.area_text ?? APP_CONFIG.localities[0]!.name),
    localityId: APP_CONFIG.defaultLocalityId,
    language: (String(row.language ?? "en") as Profile["language"]),
    role: roleRaw,
    prayerMethod: (String(row.prayer_method ?? "Karachi") as Profile["prayerMethod"]),
    asrSchool: (String(row.asr_school ?? "Hanafi") as Profile["asrSchool"]),
    prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    hijriOffset: Number(row.hijri_offset ?? 0),
    primaryMasjidId: row.primary_masjid_id ? String(row.primary_masjid_id) : undefined,
    notificationPrefs:
      row.notification_prefs && typeof row.notification_prefs === "object"
        ? { ...defaultNotifPrefs, ...(row.notification_prefs as Partial<typeof defaultNotifPrefs>) }
        : defaultNotifPrefs,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapCategory(row: Row): Category {
  return {
    id: String(row.id),
    parentId: row.parent_id ? String(row.parent_id) : null,
    slug: String(row.slug),
    name: String(row.name),
    icon: String(row.icon ?? "category"),
    tint: (String(row.tint ?? "powder") as Category["tint"]),
    sort: Number(row.sort ?? 0),
    synonyms: Array.isArray(row.synonyms) ? (row.synonyms as string[]) : [],
    subcategories: Array.isArray(row.subcategories) ? (row.subcategories as string[]) : [],
  };
}

function mapBusiness(row: Row, categoryIds: string[] = []): Business {
  const hoursRaw = row.hours && typeof row.hours === "object" && "days" in (row.hours as Row)
    ? (row.hours as WeeklyHours)
    : createPresetHours("mon_sat_9_8");
  const photosRaw = Array.isArray(row.business_photos)
    ? (row.business_photos as Row[])
        .map((p) => ({
          id: String(p.id),
          url: String(p.url),
          alt: String(p.alt ?? ""),
          sort: Number(p.sort ?? 0),
        }))
        .sort((a, b) => a.sort - b.sort)
    : [];
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ""),
    categoryIds: Array.isArray(row.category_ids) ? (row.category_ids as string[]) : categoryIds,
    phone: String(row.phone ?? ""),
    whatsapp: row.whatsapp ? String(row.whatsapp) : undefined,
    showPhone: Boolean(row.show_phone ?? true),
    showWhatsapp: Boolean(row.show_whatsapp ?? true),
    email: row.email ? String(row.email) : undefined,
    website: row.website ? String(row.website) : undefined,
    googleMapsUrl: row.google_maps_url ? String(row.google_maps_url) : undefined,
    instagram: row.instagram ? String(row.instagram) : undefined,
    addressText: String(row.address_text ?? ""),
    landmark: row.landmark ? String(row.landmark) : undefined,
    locality: String(row.locality ?? ""),
    city: String(row.city ?? APP_CONFIG.defaultCity),
    lat: Number(row.lat ?? APP_CONFIG.defaultLat),
    lng: Number(row.lng ?? APP_CONFIG.defaultLng),
    hours: hoursRaw,
    is24h: Boolean(row.is_24h ?? false),
    languages: Array.isArray(row.languages) ? (row.languages as string[]) : ["English", "Hindi"],
    tags: Array.isArray(row.tags) ? (row.tags as Business["tags"]) : [],
    halalVerified: Boolean(row.halal_verified ?? false),
    logoUrl: row.logo_url ? String(row.logo_url) : undefined,
    photos: photosRaw,
    status: (String(row.status ?? "pending") as Business["status"]),
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
    verifiedAt: row.verified_at ? String(row.verified_at) : undefined,
    verifiedBy: row.verified_by ? String(row.verified_by) : undefined,
    avgRating: Number(row.avg_rating ?? 0),
    reviewCount: Number(row.review_count ?? 0),
    isDemo: Boolean(row.is_demo ?? false),
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapMasjid(row: Row, jamaatTimes: JamaatTimeEntry[] = []): Masjid {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    addressText: String(row.address_text ?? ""),
    googleMapsUrl: row.google_maps_url ? String(row.google_maps_url) : undefined,
    locality: String(row.locality ?? ""),
    city: String(row.city ?? APP_CONFIG.defaultCity),
    lat: Number(row.lat ?? APP_CONFIG.defaultLat),
    lng: Number(row.lng ?? APP_CONFIG.defaultLng),
    phones: Array.isArray(row.phones) ? (row.phones as string[]) : [],
    showCommitteeContact: Boolean(row.show_committee_contact ?? false),
    facilities: Array.isArray(row.facilities) ? (row.facilities as Masjid["facilities"]) : [],
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    verified: Boolean(row.verified ?? false),
    verifiedAt: row.verified_at ? String(row.verified_at) : undefined,
    verifiedBy: row.verified_by ? String(row.verified_by) : undefined,
    donationInfo: (row.donation_info && typeof row.donation_info === "object"
      ? row.donation_info
      : {}) as DonationInfo,
    jamaatTimes,
    adminUserIds: [],
    followerCount: 0,
    isDemo: Boolean(row.is_demo ?? false),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapJamaat(row: Row): JamaatTimeEntry {
  return {
    id: String(row.id),
    masjidId: String(row.masjid_id),
    prayer: String(row.prayer) as JamaatTimeEntry["prayer"],
    time: String(row.time),
    khutbahTime: row.khutbah_time ? String(row.khutbah_time) : undefined,
    effectiveFrom: String(row.effective_from),
    updatedBy: String(row.updated_by ?? ""),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapCampaign(row: Row, masjidName = "Verified Masjid"): Campaign {
  const updatesRaw = Array.isArray(row.campaign_updates) ? (row.campaign_updates as Row[]) : [];
  const rawCat = String(row.charity_category ?? "");
  const titleLower = String(row.title ?? "").toLowerCase();
  const inferredCategory: Campaign["charityCategory"] =
    rawCat === "money" || rawCat === "clothes" || rawCat === "food_supply"
      ? rawCat
      : titleLower.includes("cloth") || titleLower.includes("blanket")
        ? "clothes"
        : titleLower.includes("food") || titleLower.includes("ration")
          ? "food_supply"
          : "money";
  return {
    id: String(row.id),
    masjidId: row.masjid_id ? String(row.masjid_id) : "",
    masjidName: row.masjid_id ? masjidName : "Admin verified team",
    masjidVerified: Boolean(row.masjid_id),
    organizerId: String(row.organizer_id ?? ""),
    type: String(row.type ?? "general") as Campaign["type"],
    charityCategory: inferredCategory,
    title: String(row.title),
    description: String(row.description ?? ""),
    locality: String(row.locality ?? ""),
    goalAmount: row.goal_amount !== null && row.goal_amount !== undefined ? Number(row.goal_amount) : undefined,
    confirmedAmount: Number(row.confirmed_amount ?? 0),
    urgency: (String(row.urgency ?? "normal") as Campaign["urgency"]),
    deadline: row.deadline ? String(row.deadline) : undefined,
    status: String(row.status ?? "live") as Campaign["status"],
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
    coverUrl: row.cover_url ? String(row.cover_url) : undefined,
    donationInfoOverride: (row.donation_info && typeof row.donation_info === "object"
      ? row.donation_info
      : undefined) as DonationInfo | undefined,
    updates: updatesRaw.map((u) => ({
      id: String(u.id),
      campaignId: String(u.campaign_id),
      authorId: String(u.author_id ?? ""),
      body: String(u.body ?? ""),
      photoPaths: Array.isArray(u.photo_paths) ? (u.photo_paths as string[]) : [],
      createdAt: String(u.created_at ?? new Date().toISOString()),
    })),
    followerCount: 0,
    isDemo: Boolean(row.is_demo ?? false),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function roleFromProfile(p: Profile): UserRole {
  if (p.role === "super_admin") return "super_admin";
  if (p.role === "admin") return "admin";
  if (p.role === "moderator") return "moderator";
  return "user";
}

export function createSupabaseRepositories(): TaawunRepositories {
  const sb = () => getSupabaseBrowserClient();

  return {
    auth: {
      async getSession(): Promise<AuthSession | null> {
        const { data } = await sb().auth.getUser();
        if (!data.user) return null;
        const { data: profRow } = await sb()
          .from("profiles")
          .select("*")
          .eq("id", data.user.id)
          .maybeSingle();
        const profile = profRow
          ? mapProfile(profRow as Row, data.user.email ?? "")
          : mapProfile(
              {
                id: data.user.id,
                display_name: data.user.user_metadata?.full_name ?? "",
                role: "user",
              },
              data.user.email ?? "",
            );
        return {
          userId: data.user.id,
          role: roleFromProfile(profile),
          profile,
        };
      },
      async signInDemo() {
        throw new Error("Use Google or Email sign-in when connected to Supabase.");
      },
      async signInWithGoogle() {
        const redirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;
        const { error } = await sb().auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error) throw error;
      },
      async signInWithEmailOtp(email: string) {
        const emailRedirectTo =
          typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;
        const { error } = await sb().auth.signInWithOtp({
          email: email.trim(),
          options: { emailRedirectTo, shouldCreateUser: true },
        });
        if (error) throw error;
        return { sent: true };
      },
      async verifyEmailOtp(email: string, token: string) {
        const { error } = await sb().auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: "email",
        });
        if (error) throw error;
        return this.getSession();
      },
      async signOut() {
        await sb().auth.signOut();
      },
      async deleteAccount() {
        await withRetry(async () => {
          const { error } = await sb().rpc("delete_my_account");
          if (error) throw error;
          await sb().auth.signOut();
        });
      },
      async switchDemoRole() {
        return this.getSession();
      },
    },

    profile: {
      async getProfile(userId) {
        return withRetry(async () => {
          const { data, error } = await sb().from("profiles").select("*").eq("id", userId).maybeSingle();
          if (error) throw error;
          return data ? mapProfile(data as Row) : null;
        });
      },
      async updateProfile(userId, patch) {
        return withRetry(async () => {
          const dbPatch: Row = {};
          if (patch.displayName !== undefined) dbPatch.display_name = patch.displayName;
          if (patch.avatarUrl !== undefined) {
            if (patch.avatarUrl === "") {
              dbPatch.avatar_url = null;
            } else if (patch.avatarUrl.startsWith("data:")) {
              let uploadedUrl: string | null = patch.avatarUrl;
              try {
                const blob = dataUrlToBlob(patch.avatarUrl);
                const storagePath = `${userId}/avatar-${Date.now()}.webp`;
                const { error: upErr } = await sb()
                  .storage.from("avatars")
                  .upload(storagePath, blob, {
                    contentType: blob.type || "image/webp",
                    upsert: false,
                  });
                if (!upErr) {
                  const { data: pub } = sb().storage.from("avatars").getPublicUrl(storagePath);
                  uploadedUrl = pub.publicUrl;
                }
              } catch {
                // Keep data URL fallback if upload fails
              }
              dbPatch.avatar_url = uploadedUrl;
            } else {
              dbPatch.avatar_url = patch.avatarUrl;
            }
          }
          if (patch.phone !== undefined) dbPatch.phone = patch.phone;
          if (patch.areaText !== undefined) dbPatch.area_text = patch.areaText;
          if (patch.language !== undefined) dbPatch.language = patch.language;
          if (patch.prayerMethod !== undefined) dbPatch.prayer_method = patch.prayerMethod;
          if (patch.asrSchool !== undefined) dbPatch.asr_school = patch.asrSchool;
          if (patch.hijriOffset !== undefined) dbPatch.hijri_offset = patch.hijriOffset;
          if (patch.primaryMasjidId !== undefined) dbPatch.primary_masjid_id = patch.primaryMasjidId;
          if (patch.notificationPrefs !== undefined) dbPatch.notification_prefs = patch.notificationPrefs;

          const { data, error } = await sb()
            .from("profiles")
            .update(dbPatch)
            .eq("id", userId)
            .select("*")
            .single();
          if (error) throw error;
          return mapProfile(data as Row);
        });
      },
      async getFavorites(userId) {
        return withRetry(async () => {
          const { data, error } = await sb().from("favorites").select("business_id").eq("user_id", userId);
          if (error) throw error;
          return (data ?? []).map((r) => String((r as Row).business_id));
        });
      },
      async toggleFavorite(userId, businessId) {
        return withRetry(async () => {
          const { data: existing } = await sb()
            .from("favorites")
            .select("business_id")
            .eq("user_id", userId)
            .eq("business_id", businessId)
            .maybeSingle();
          if (existing) {
            await sb().from("favorites").delete().eq("user_id", userId).eq("business_id", businessId);
          } else {
            await sb().from("favorites").insert({ user_id: userId, business_id: businessId });
          }
          return this.getFavorites(userId);
        });
      },
      async getFollows(userId) {
        return withRetry(async () => {
          const { data, error } = await sb().from("follows").select("*").eq("user_id", userId);
          if (error) throw error;
          return (data ?? []).map((r): Follow => ({
            userId: String((r as Row).user_id),
            targetType: String((r as Row).target_type) as Follow["targetType"],
            targetId: String((r as Row).target_id),
            createdAt: String((r as Row).created_at),
          }));
        });
      },
      async toggleFollow(userId, targetType, targetId) {
        return withRetry(async () => {
          const { data: existing } = await sb()
            .from("follows")
            .select("target_id")
            .eq("user_id", userId)
            .eq("target_type", targetType)
            .eq("target_id", targetId)
            .maybeSingle();
          if (existing) {
            await sb()
              .from("follows")
              .delete()
              .eq("user_id", userId)
              .eq("target_type", targetType)
              .eq("target_id", targetId);
          } else {
            await sb().from("follows").insert({ user_id: userId, target_type: targetType, target_id: targetId });
          }
          return this.getFollows(userId);
        });
      },
      async blockUser(blockerId, blockedUserId) {
        await withRetry(async () => {
          await sb().from("user_blocks").upsert({ blocker_id: blockerId, blocked_user_id: blockedUserId });
        });
      },
      async getBlockedUserIds(blockerId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("user_blocks")
            .select("blocked_user_id")
            .eq("blocker_id", blockerId);
          if (error) throw error;
          return (data ?? []).map((r) => String((r as Row).blocked_user_id));
        });
      },
      async listAllProfiles() {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("profiles")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100);
          if (error) throw error;
          return (data ?? []).map((r) => mapProfile(r as Row));
        });
      },
      async adminSetRole(targetUserId, newRole) {
        return withRetry(async () => {
          const { data, error } = await sb().rpc("admin_set_role", {
            target_user_id: targetUserId,
            new_role: newRole,
          });
          if (error) throw error;
          return mapProfile(data as Row);
        });
      },
    },

    business: {
      async listCategories() {
        return withRetry(async () => {
          const { data, error } = await sb().from("categories").select("*").order("sort", { ascending: true });
          if (error) throw error;
          return (data ?? []).map((r) => mapCategory(r as Row));
        });
      },
      async searchBusinesses(params) {
        return withRetry(async () => {
          const { data, error } = await sb().rpc("search_businesses", {
            p_lat: params.lat,
            p_lng: params.lng,
            p_radius_m: (params.radiusKm ?? 10) * 1000,
            p_q: params.query?.trim() || null,
            p_category_ids: params.categoryIds?.length ? params.categoryIds : null,
            p_verified_only: Boolean(params.verifiedOnly),
            p_min_rating: params.minRating ?? 0,
            p_languages: params.languages?.length ? params.languages : null,
            p_tags: params.tags?.length ? params.tags : null,
            p_sort: params.sort ?? "nearest",
            p_limit: params.limit ?? 20,
            p_offset: params.offset ?? 0,
          });
          if (error) throw error;
          const now = new Date();
          const items: BusinessWithDistance[] = (data ?? []).map((raw: Row) => {
            const biz = mapBusiness(raw);
            const openState = evaluateOpenNow(biz.hours, now);
            return {
              ...biz,
              distanceKm: Math.round((Number(raw.distance_m ?? 0) / 1000) * 100) / 100,
              isOpenNow: openState.isOpen,
              closesSoon: openState.closesSoon,
              statusLabel: openState.statusLabel,
              score: 1,
            };
          });
          // Hydrate photos when search_businesses RPC doesn't include business_photos
          const missingPhotoIds = items.filter((b) => b.photos.length === 0).map((b) => b.id);
          if (missingPhotoIds.length > 0) {
            const { data: photoRows } = await sb()
              .from("business_photos")
              .select("id, business_id, url, alt, sort")
              .in("business_id", missingPhotoIds)
              .order("sort", { ascending: true });
            if (photoRows && photoRows.length > 0) {
              const photoMap = new Map<string, Business["photos"]>();
              for (const row of photoRows as Row[]) {
                const bid = String(row.business_id);
                const list = photoMap.get(bid) ?? [];
                list.push({
                  id: String(row.id),
                  url: String(row.url),
                  alt: String(row.alt ?? ""),
                  sort: Number(row.sort ?? 0),
                });
                photoMap.set(bid, list);
              }
              for (const item of items) {
                if (item.photos.length === 0) {
                  const found = photoMap.get(item.id);
                  if (found) item.photos = found;
                }
              }
            }
          }
          const filtered = params.openNow ? items.filter((b) => b.isOpenNow) : items;
          return { items: filtered, total: filtered.length };
        });
      },
      async getBusinessById(id, userLat = APP_CONFIG.defaultLat, userLng = APP_CONFIG.defaultLng) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("businesses")
            .select("*, business_categories(category_id), business_photos(id, url, alt, sort)")
            .eq("id", id)
            .is("deleted_at", null)
            .maybeSingle();
          if (error) throw error;
          if (!data) return null;
          const catIds = Array.isArray((data as Row).business_categories)
            ? ((data as Row).business_categories as Row[]).map((c) => String(c.category_id))
            : [];
          const biz = mapBusiness(data as Row, catIds);
          const openState = evaluateOpenNow(biz.hours, new Date());
          return {
            ...biz,
            distanceKm: haversineDistanceKm(userLat, userLng, biz.lat, biz.lng),
            isOpenNow: openState.isOpen,
            closesSoon: openState.closesSoon,
            statusLabel: openState.statusLabel,
            score: 1,
          };
        });
      },
      async listMyBusinesses(ownerId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("businesses")
            .select("*, business_photos(id, url, alt, sort)")
            .eq("owner_id", ownerId)
            .is("deleted_at", null)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((r) => mapBusiness(r as Row));
        });
      },
      async listPendingBusinesses() {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("businesses")
            .select("*, business_photos(id, url, alt, sort)")
            .eq("status", "pending")
            .is("deleted_at", null)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((r) => mapBusiness(r as Row));
        });
      },
      async createBusiness(ownerId, input, asDraft = false) {
        return withRetry(async () => {
          const pointWkt = `POINT(${input.lng} ${input.lat})`;
          const { data, error } = await sb()
            .from("businesses")
            .insert({
              owner_id: ownerId,
              name: input.name,
              slug: `${slugify(input.name)}-${Date.now().toString(36)}`,
              description: input.description,
              phone: input.phone,
              whatsapp: input.whatsappSameAsPhone ? input.phone : input.whatsapp || null,
              show_phone: input.showPhone,
              show_whatsapp: input.showWhatsapp,
              email: input.email || null,
              website: input.website || null,
              google_maps_url: input.googleMapsUrl || null,
              instagram: input.instagram || null,
              address_text: input.addressText,
              landmark: input.landmark || null,
              locality: input.locality,
              city: input.city || APP_CONFIG.defaultCity,
              location: pointWkt,
              hours: input.hours,
              is_24h: input.hours.mode === "24h",
              languages: input.languages,
              tags: input.tags,
              logo_url: input.logoUrl || null,
              status: asDraft ? "draft" : "pending",
              is_demo: false,
            })
            .select("*")
            .single();
          if (error) throw error;
          const bizId = String((data as Row).id);
          let resolvedLogoUrl: string | undefined = input.logoUrl || undefined;
          if (input.logoUrl?.startsWith("data:")) {
            try {
              const blob = dataUrlToBlob(input.logoUrl);
              const storagePath = `${ownerId}/${bizId}/logo-${Date.now()}.webp`;
              const { error: upErr } = await sb()
                .storage.from("business-photos")
                .upload(storagePath, blob, {
                  contentType: blob.type || "image/webp",
                  upsert: false,
                });
              if (!upErr) {
                const { data: pub } = sb().storage.from("business-photos").getPublicUrl(storagePath);
                resolvedLogoUrl = pub.publicUrl;
                await sb().from("businesses").update({ logo_url: resolvedLogoUrl }).eq("id", bizId);
              }
            } catch {
              // Keep data URL fallback if bucket upload fails
            }
          }
          if (input.categoryIds.length > 0) {
            await sb()
              .from("business_categories")
              .insert(input.categoryIds.map((cid) => ({ business_id: bizId, category_id: cid })));
          }
          const uploadedPhotos: Business["photos"] = [];
          for (let i = 0; i < (input.photos?.length ?? 0); i++) {
            const item = input.photos[i]!;
            let publicUrl = item.url;
            if (item.url.startsWith("data:")) {
              try {
                const blob = dataUrlToBlob(item.url);
                const storagePath = `${ownerId}/${bizId}/${Date.now()}-${i}.webp`;
                const { error: upErr } = await sb()
                  .storage.from("business-photos")
                  .upload(storagePath, blob, {
                    contentType: blob.type || "image/webp",
                    upsert: false,
                  });
                if (!upErr) {
                  const { data: pub } = sb().storage.from("business-photos").getPublicUrl(storagePath);
                  publicUrl = pub.publicUrl;
                }
              } catch {
                // Keep compressed data URL if bucket upload fails so owner never loses the photo
              }
            }
            const { data: photoRow } = await sb()
              .from("business_photos")
              .insert({
                business_id: bizId,
                url: publicUrl,
                alt: item.alt || input.name,
                sort: i,
              })
              .select("*")
              .maybeSingle();
            uploadedPhotos.push({
              id: photoRow ? String((photoRow as Row).id) : item.id,
              url: publicUrl,
              alt: item.alt || input.name,
              sort: i,
            });
          }
          const mapped = mapBusiness(data as Row, input.categoryIds);
          return { ...mapped, logoUrl: resolvedLogoUrl ?? mapped.logoUrl, photos: uploadedPhotos };
        });
      },
      async updateBusiness(id, ownerId, input, resubmit = false) {
        return withRetry(async () => {
          const patch: Row = {};
          if (input.name !== undefined) patch.name = input.name;
          if (input.description !== undefined) patch.description = input.description;
          if (input.phone !== undefined) patch.phone = input.phone;
          if (input.googleMapsUrl !== undefined) patch.google_maps_url = input.googleMapsUrl || null;
          if (input.addressText !== undefined) patch.address_text = input.addressText;
          if (input.logoUrl !== undefined) {
            if (input.logoUrl === "") {
              patch.logo_url = null;
            } else if (input.logoUrl.startsWith("data:")) {
              let uploadedUrl: string = input.logoUrl;
              try {
                const blob = dataUrlToBlob(input.logoUrl);
                const storagePath = `${ownerId}/${id}/logo-${Date.now()}.webp`;
                const { error: upErr } = await sb()
                  .storage.from("business-photos")
                  .upload(storagePath, blob, {
                    contentType: blob.type || "image/webp",
                    upsert: false,
                  });
                if (!upErr) {
                  const { data: pub } = sb().storage.from("business-photos").getPublicUrl(storagePath);
                  uploadedUrl = pub.publicUrl;
                }
              } catch {
                // Keep data URL fallback if upload fails
              }
              patch.logo_url = uploadedUrl;
            } else {
              patch.logo_url = input.logoUrl;
            }
          }
          if (input.hours !== undefined) {
            patch.hours = input.hours;
            patch.is_24h = input.hours.mode === "24h";
          }
          if (resubmit) {
            patch.status = "pending";
            patch.rejection_reason = null;
          }
          const { data, error } = await sb().from("businesses").update(patch).eq("id", id).select("*").single();
          if (error) throw error;
          return mapBusiness(data as Row);
        });
      },
      async softDeleteBusiness(id) {
        await withRetry(async () => {
          const { error } = await sb()
            .from("businesses")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", id);
          if (error) throw error;
        });
      },
      async moderateBusiness(id, decision, reason) {
        return withRetry(async () => {
          const { data: userData } = await sb().auth.getUser();
          const patch: Row = {
            status: decision,
            rejection_reason: decision === "rejected" || decision === "suspended" ? reason ?? null : null,
            verified_at: decision === "live" ? new Date().toISOString() : null,
            verified_by: decision === "live" ? userData.user?.id ?? null : null,
          };
          const { data, error } = await sb().from("businesses").update(patch).eq("id", id).select("*").single();
          if (error) throw error;
          return mapBusiness(data as Row);
        });
      },
      async checkDuplicateNearby() {
        return null;
      },
    },

    review: {
      async listByBusiness(businessId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("reviews")
            .select("*, profiles(display_name)")
            .eq("business_id", businessId)
            .eq("status", "visible")
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((r): Review => {
            const row = r as Row;
            const prof = row.profiles as Row | null;
            return {
              id: String(row.id),
              businessId: String(row.business_id),
              userId: String(row.user_id),
              userName: prof?.display_name ? String(prof.display_name) : "Neighbour",
              rating: Number(row.rating),
              body: String(row.body ?? ""),
              ownerReply: row.owner_reply ? String(row.owner_reply) : undefined,
              ownerReplyAt: row.owner_reply_at ? String(row.owner_reply_at) : undefined,
              status: String(row.status) as Review["status"],
              reportCount: 0,
              isDemo: false,
              createdAt: String(row.created_at),
            };
          });
        });
      },
      async createReview(businessId, userId, userName, input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("reviews")
            .insert({ business_id: businessId, user_id: userId, rating: input.rating, body: input.body })
            .select("*")
            .single();
          if (error) throw error;
          const row = data as Row;
          return {
            id: String(row.id),
            businessId,
            userId,
            userName,
            rating: Number(row.rating),
            body: String(row.body ?? ""),
            status: "visible",
            reportCount: 0,
            isDemo: false,
            createdAt: String(row.created_at),
          };
        });
      },
      async replyToReview(reviewId, _ownerId, reply) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("reviews")
            .update({ owner_reply: reply, owner_reply_at: new Date().toISOString() })
            .eq("id", reviewId)
            .select("*")
            .single();
          if (error) throw error;
          const row = data as Row;
          return {
            id: String(row.id),
            businessId: String(row.business_id),
            userId: String(row.user_id),
            userName: "Neighbour",
            rating: Number(row.rating),
            body: String(row.body ?? ""),
            ownerReply: String(row.owner_reply ?? ""),
            ownerReplyAt: row.owner_reply_at ? String(row.owner_reply_at) : undefined,
            status: String(row.status) as Review["status"],
            reportCount: 0,
            isDemo: false,
            createdAt: String(row.created_at),
          };
        });
      },
      async reportReview(reviewId, reporterId, reason) {
        return withRetry(async () => {
          await sb().from("reports").insert({
            reporter_id: reporterId,
            target_type: "review",
            target_id: reviewId,
            reason,
          });
          const { data, error } = await sb().from("reviews").select("*").eq("id", reviewId).single();
          if (error) throw error;
          const row = data as Row;
          return {
            id: String(row.id),
            businessId: String(row.business_id),
            userId: String(row.user_id),
            userName: "Neighbour",
            rating: Number(row.rating),
            body: String(row.body ?? ""),
            status: String(row.status) as Review["status"],
            reportCount: 1,
            isDemo: false,
            createdAt: String(row.created_at),
          };
        });
      },
    },

    masjid: {
      async listNearby(lat, lng, radiusKm = 50): Promise<MasjidWithDistance[]> {
        return withRetry(async () => {
          const { data, error } = await sb().rpc("nearby_masjids", {
            p_lat: lat,
            p_lng: lng,
            p_radius_m: radiusKm * 1000,
            p_limit: 25,
          });
          if (error) throw error;
          const ids = (data ?? []).map((r: Row) => String(r.id));
          const { data: jamaatRows } = ids.length
            ? await sb().from("jamaat_times").select("*").in("masjid_id", ids)
            : { data: [] };
          const jamaatByMasjid = new Map<string, JamaatTimeEntry[]>();
          for (const j of (jamaatRows ?? []) as Row[]) {
            const entry = mapJamaat(j);
            const list = jamaatByMasjid.get(entry.masjidId) ?? [];
            list.push(entry);
            jamaatByMasjid.set(entry.masjidId, list);
          }
          const now = new Date();
          return (data ?? []).map((r: Row) => {
            const id = String(r.id);
            const jt = jamaatByMasjid.get(id) ?? [];
            const m = mapMasjid(r, jt);
            return {
              ...m,
              distanceKm: Math.round((Number(r.distance_m ?? 0) / 1000) * 100) / 100,
              nextJamaat: getNextJamaatFromTable(jt, now),
            };
          });
        });
      },
      async getById(id, lat = APP_CONFIG.defaultLat, lng = APP_CONFIG.defaultLng) {
        if (!UUID_RE.test(id)) return null;
        return withRetry(async () => {
          const { data, error } = await sb().from("masjids").select("*").eq("id", id).maybeSingle();
          if (error) throw error;
          if (!data) return null;
          const { data: jtRows } = await sb().from("jamaat_times").select("*").eq("masjid_id", id);
          const jt = ((jtRows ?? []) as Row[]).map(mapJamaat);
          const m = mapMasjid(data as Row, jt);
          return {
            ...m,
            distanceKm: haversineDistanceKm(lat, lng, m.lat, m.lng),
            nextJamaat: getNextJamaatFromTable(jt, new Date()),
          };
        });
      },
      async createMasjid(input) {
        return withRetry(async () => {
          const { data: userData } = await sb().auth.getUser();
          const uid = userData.user?.id ?? "admin";
          let resolvedPhotoUrl: string | null = input.photoUrl || null;
          if (input.photoUrl?.startsWith("data:")) {
            try {
              const blob = dataUrlToBlob(input.photoUrl);
              const storagePath = `${uid}/masjid-logos/${Date.now()}.webp`;
              const { error: upErr } = await sb()
                .storage.from("business-photos")
                .upload(storagePath, blob, {
                  contentType: blob.type || "image/webp",
                  upsert: false,
                });
              if (!upErr) {
                const { data: pub } = sb().storage.from("business-photos").getPublicUrl(storagePath);
                resolvedPhotoUrl = pub.publicUrl;
              }
            } catch {
              // Keep data URL fallback if upload fails
            }
          }
          const slug = `${slugify(input.name)}-${Date.now().toString(36).slice(-4)}`;
          const { data, error } = await sb()
            .from("masjids")
            .insert({
              name: input.name,
              slug,
              address_text: input.addressText,
              google_maps_url: input.googleMapsUrl || null,
              locality: input.locality,
              city: input.city,
              location: `SRID=4326;POINT(${input.lng} ${input.lat})`,
              phones: input.phone ? [input.phone] : [],
              show_committee_contact: Boolean(input.showCommitteeContact && input.phone),
              facilities: input.facilities,
              photo_url: resolvedPhotoUrl,
              verified: Boolean(input.verified),
              verified_at: input.verified ? new Date().toISOString() : null,
              verified_by: input.verified ? userData.user?.id ?? null : null,
              is_demo: false,
            })
            .select("*")
            .single();
          if (error) throw error;
          return mapMasjid(data as Row);
        });
      },
      async updateMasjid(id, patch) {
        return withRetry(async () => {
          const dbPatch: Row = {};
          if (patch.name) dbPatch.name = patch.name;
          if (patch.addressText) dbPatch.address_text = patch.addressText;
          if (patch.googleMapsUrl !== undefined) dbPatch.google_maps_url = patch.googleMapsUrl || null;
          if (patch.facilities) dbPatch.facilities = patch.facilities;
          if (patch.showCommitteeContact !== undefined) dbPatch.show_committee_contact = patch.showCommitteeContact;
          if (patch.photoUrl !== undefined) {
            if (patch.photoUrl === "") {
              dbPatch.photo_url = null;
            } else if (patch.photoUrl.startsWith("data:")) {
              const { data: userData } = await sb().auth.getUser();
              const uid = userData.user?.id ?? "admin";
              let uploadedUrl: string = patch.photoUrl;
              try {
                const blob = dataUrlToBlob(patch.photoUrl);
                const storagePath = `${uid}/masjid-logos/${id}-${Date.now()}.webp`;
                const { error: upErr } = await sb()
                  .storage.from("business-photos")
                  .upload(storagePath, blob, {
                    contentType: blob.type || "image/webp",
                    upsert: false,
                  });
                if (!upErr) {
                  const { data: pub } = sb().storage.from("business-photos").getPublicUrl(storagePath);
                  uploadedUrl = pub.publicUrl;
                }
              } catch {
                // Keep data URL fallback if upload fails
              }
              dbPatch.photo_url = uploadedUrl;
            } else {
              dbPatch.photo_url = patch.photoUrl;
            }
          }
          const { data, error } = await sb().from("masjids").update(dbPatch).eq("id", id).select("*").single();
          if (error) throw error;
          return mapMasjid(data as Row);
        });
      },
      async updateJamaatTimes(masjidId, entries) {
        return withRetry(async () => {
          const rows = entries.map((e) => ({
            masjid_id: masjidId,
            prayer: e.prayer,
            time: e.time,
            khutbah_time: e.khutbahTime ?? null,
            effective_from: e.effectiveFrom,
            updated_by: e.updatedBy || null,
            updated_at: new Date().toISOString(),
          }));
          const { error } = await sb().from("jamaat_times").upsert(rows, { onConflict: "masjid_id,prayer" });
          if (error) throw error;
          const m = await this.getById(masjidId);
          if (!m) throw new Error("Masjid not found");
          return m;
        });
      },
      async submitClaim(masjidId, userId, userName, input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("masjid_claims")
            .insert({
              masjid_id: masjidId,
              user_id: userId,
              role_title: input.roleTitle,
              phone: input.phone,
              note: input.note,
              proof_path: input.proofUrl ?? null,
            })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            masjidId,
            masjidName: "",
            userId,
            userName,
            roleTitle: input.roleTitle,
            phone: input.phone,
            note: input.note,
            status: "pending",
            createdAt: String(r.created_at),
          };
        });
      },
      async listClaims() {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("masjid_claims")
            .select("*, masjids(name), profiles(display_name)")
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((raw): MasjidClaim => {
            const r = raw as Row;
            return {
              id: String(r.id),
              masjidId: String(r.masjid_id),
              masjidName: String((r.masjids as Row | null)?.name ?? "Masjid"),
              userId: String(r.user_id),
              userName: String((r.profiles as Row | null)?.display_name ?? "Applicant"),
              roleTitle: String(r.role_title),
              phone: String(r.phone),
              note: String(r.note ?? ""),
              proofUrl: r.proof_path ? String(r.proof_path) : undefined,
              status: String(r.status) as MasjidClaim["status"],
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async moderateClaim(claimId, decision) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("masjid_claims")
            .update({ status: decision })
            .eq("id", claimId)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          if (decision === "approved") {
            await sb().from("masjid_admins").upsert({
              masjid_id: r.masjid_id,
              user_id: r.user_id,
              role_title: r.role_title,
            });
          }
          return {
            id: String(r.id),
            masjidId: String(r.masjid_id),
            masjidName: "",
            userId: String(r.user_id),
            userName: "",
            roleTitle: String(r.role_title),
            phone: String(r.phone),
            note: String(r.note ?? ""),
            status: decision,
            createdAt: String(r.created_at),
          };
        });
      },
    },

    announcement: {
      async listLive(filters) {
        return withRetry(async () => {
          let q = sb()
            .from("announcements")
            .select("*, masjids(name, locality)")
            .eq("status", "live")
            .gt("expires_at", new Date().toISOString())
            .order("created_at", { ascending: false });
          if (filters?.type) q = q.eq("type", filters.type);
          if (filters?.masjidId) q = q.eq("masjid_id", filters.masjidId);
          const { data, error } = await q;
          if (error) throw error;
          return (data ?? []).map((raw): Announcement => {
            const r = raw as Row;
            const m = r.masjids as Row | null;
            return {
              id: String(r.id),
              masjidId: String(r.masjid_id),
              masjidName: String(m?.name ?? "Masjid"),
              authorId: String(r.author_id ?? ""),
              type: String(r.type) as Announcement["type"],
              title: String(r.title),
              body: String(r.body),
              deceasedName: r.deceased_name ? String(r.deceased_name) : undefined,
              placeText: r.place_text ? String(r.place_text) : undefined,
              locality: String(m?.locality ?? APP_CONFIG.defaultCity),
              lat: APP_CONFIG.defaultLat,
              lng: APP_CONFIG.defaultLng,
              eventAt: r.event_at ? String(r.event_at) : undefined,
              expiresAt: String(r.expires_at),
              status: "live",
              isDemo: Boolean(r.is_demo ?? false),
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async listUrgentWithinRadius(_lat, _lng, _radiusKm, _followedMasjidIds) {
        const all = await this.listLive();
        return all.filter((a) => a.type === "janaza" || a.type === "urgent");
      },
      async createAnnouncement(input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("announcements")
            .insert({
              masjid_id: input.masjidId,
              author_id: input.authorId,
              type: input.type,
              title: input.title,
              body: input.body,
              deceased_name: input.deceasedName ?? null,
              place_text: input.placeText ?? null,
              event_at: input.eventAt ?? null,
              expires_at: input.expiresAt,
              status: "live",
            })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            ...input,
            id: String(r.id),
            status: "live",
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
      async removeAnnouncement(id) {
        await withRetry(async () => {
          const { error } = await sb().from("announcements").update({ status: "removed" }).eq("id", id);
          if (error) throw error;
        });
      },
    },

    campaign: {
      async listLive() {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("campaigns")
            .select("*, masjids(name), campaign_updates(*)")
            .in("status", ["live", "completed"])
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((r) =>
            mapCampaign(r as Row, String(((r as Row).masjids as Row | null)?.name ?? "Verified Masjid")),
          );
        });
      },
      async listPending() {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("campaigns")
            .select("*, masjids(name), campaign_updates(*)")
            .eq("status", "pending")
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((r) =>
            mapCampaign(r as Row, String(((r as Row).masjids as Row | null)?.name ?? "Admin verified team")),
          );
        });
      },
      async listAllForMasjid(masjidId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("campaigns")
            .select("*, masjids(name), campaign_updates(*)")
            .eq("masjid_id", masjidId)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((r) =>
            mapCampaign(r as Row, String(((r as Row).masjids as Row | null)?.name ?? "Verified Masjid")),
          );
        });
      },
      async getById(id) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("campaigns")
            .select("*, masjids(name), campaign_updates(*)")
            .eq("id", id)
            .maybeSingle();
          if (error) throw error;
          return data
            ? mapCampaign(data as Row, String(((data as Row).masjids as Row | null)?.name ?? "Verified Masjid"))
            : null;
        });
      },
      async createCampaign(input) {
        return withRetry(async () => {
          let donationInfo = input.donationInfoOverride ?? null;
          if (donationInfo?.upiQrUrl?.startsWith("data:")) {
            try {
              const blob = dataUrlToBlob(donationInfo.upiQrUrl);
              const storagePath = `${input.organizerId}/qr-${Date.now()}.webp`;
              const { error: upErr } = await sb()
                .storage.from("campaign-images")
                .upload(storagePath, blob, {
                  contentType: blob.type || "image/webp",
                  upsert: false,
                });
              if (!upErr) {
                const { data: pub } = sb().storage.from("campaign-images").getPublicUrl(storagePath);
                donationInfo = { ...donationInfo, upiQrUrl: pub.publicUrl };
              }
            } catch {
              // Keep data URL fallback if bucket upload fails
            }
          }
          const { data, error } = await sb()
            .from("campaigns")
            .insert({
              masjid_id: input.masjidId || null,
              organizer_id: input.organizerId,
              type: input.type,
              charity_category: input.charityCategory,
              title: input.title,
              description: input.description,
              locality: input.locality,
              goal_amount: input.goalAmount ?? null,
              urgency: input.urgency,
              deadline: input.deadline ?? null,
              status: input.status,
              cover_url: input.coverUrl ?? null,
              donation_info: donationInfo,
            })
            .select("*")
            .single();
          if (error) throw error;
          return mapCampaign(data as Row, input.masjidName);
        });
      },
      async moderateCampaign(id, decision, reason) {
        return withRetry(async () => {
          const patch: Row = {
            status: decision,
            rejection_reason: decision === "rejected" ? reason ?? null : null,
          };
          const { data, error } = await sb()
            .from("campaigns")
            .update(patch)
            .eq("id", id)
            .select("*, masjids(name), campaign_updates(*)")
            .single();
          if (error) throw error;
          return mapCampaign(
            data as Row,
            String(((data as Row).masjids as Row | null)?.name ?? "Admin verified team"),
          );
        });
      },
      async addUpdate(campaignId, authorId, body, photoPaths) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("campaign_updates")
            .insert({ campaign_id: campaignId, author_id: authorId, body, photo_paths: photoPaths })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            campaignId,
            authorId,
            body,
            photoPaths,
            createdAt: String(r.created_at),
          };
        });
      },
      async updateStatus(campaignId, status) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("campaigns")
            .update({ status })
            .eq("id", campaignId)
            .select("*")
            .single();
          if (error) throw error;
          return mapCampaign(data as Row);
        });
      },
    },

    pledge: {
      async createPledge({ campaignId, masjidId, donorId, donorName, input }) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("pledges")
            .insert({
              campaign_id: campaignId ?? null,
              masjid_id: masjidId,
              donor_id: donorId,
              amount: input.amount,
              mode: input.mode,
              is_anonymous: input.isAnonymous,
              note: input.note ?? null,
              status: "reported",
            })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            campaignId,
            masjidId,
            masjidName: "",
            donorId,
            donorName: input.isAnonymous ? "Anonymous" : donorName,
            amount: input.amount,
            mode: input.mode,
            isAnonymous: input.isAnonymous,
            note: input.note,
            status: "reported",
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
      async listByMasjid(masjidId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("pledges")
            .select("*, campaigns(title), profiles(display_name)")
            .eq("masjid_id", masjidId)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((raw): Pledge => {
            const r = raw as Row;
            const anon = Boolean(r.is_anonymous);
            return {
              id: String(r.id),
              campaignId: r.campaign_id ? String(r.campaign_id) : undefined,
              campaignTitle: (r.campaigns as Row | null)?.title ? String((r.campaigns as Row).title) : undefined,
              masjidId: String(r.masjid_id),
              masjidName: "",
              donorId: String(r.donor_id),
              donorName: anon ? "Anonymous" : String((r.profiles as Row | null)?.display_name ?? "Donor"),
              amount: Number(r.amount),
              mode: String(r.mode) as Pledge["mode"],
              isAnonymous: anon,
              note: r.note ? String(r.note) : undefined,
              status: String(r.status) as Pledge["status"],
              isDemo: false,
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async listByUser(userId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("pledges")
            .select("*")
            .eq("donor_id", userId)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((raw): Pledge => {
            const r = raw as Row;
            return {
              id: String(r.id),
              campaignId: r.campaign_id ? String(r.campaign_id) : undefined,
              masjidId: String(r.masjid_id),
              masjidName: "",
              donorId: userId,
              donorName: r.is_anonymous ? "Anonymous" : "You",
              amount: Number(r.amount),
              mode: String(r.mode) as Pledge["mode"],
              isAnonymous: Boolean(r.is_anonymous),
              note: r.note ? String(r.note) : undefined,
              status: String(r.status) as Pledge["status"],
              isDemo: false,
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async updatePledgeStatus(pledgeId, status, confirmedBy) {
        return withRetry(async () => {
          if (status === "confirmed") {
            const { data, error } = await sb().rpc("confirm_pledge", { p_pledge_id: pledgeId });
            if (error) throw error;
            const r = data as Row;
            return {
              id: String(r.id),
              masjidId: String(r.masjid_id),
              masjidName: "",
              donorId: String(r.donor_id),
              donorName: "Donor",
              amount: Number(r.amount),
              mode: String(r.mode) as Pledge["mode"],
              isAnonymous: Boolean(r.is_anonymous),
              status: "confirmed",
              confirmedBy,
              confirmedAt: new Date().toISOString(),
              isDemo: false,
              createdAt: String(r.created_at),
            };
          }
          const { data, error } = await sb()
            .from("pledges")
            .update({ status })
            .eq("id", pledgeId)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            masjidId: String(r.masjid_id),
            masjidName: "",
            donorId: String(r.donor_id),
            donorName: "Donor",
            amount: Number(r.amount),
            mode: String(r.mode) as Pledge["mode"],
            isAnonymous: Boolean(r.is_anonymous),
            status,
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
    },

    helpRequest: {
      async createRequest(requesterId, requesterFirstName, createdById, input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("help_requests")
            .insert({
              requester_id: requesterId,
              created_by_id: createdById,
              need_category: input.needCategory,
              household_size: input.householdSize,
              description: input.description ?? null,
              locality: input.locality,
              contact_phone: input.contactPhone,
              contact_whatsapp: input.contactWhatsapp ?? null,
              assigned_masjid_id: input.assignedMasjidId,
              consent_at: new Date().toISOString(),
              status: "submitted",
            })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            requesterId,
            requesterFirstName,
            createdById,
            needCategory: input.needCategory,
            householdSize: input.householdSize,
            description: input.description,
            locality: input.locality,
            contactPhone: input.contactPhone,
            contactWhatsapp: input.contactWhatsapp,
            assignedMasjidId: input.assignedMasjidId,
            assignedMasjidName: "Assigned Masjid",
            consentAt: String(r.consent_at),
            status: "submitted",
            notes: [],
            isDemo: false,
            createdAt: String(r.created_at),
            updatedAt: String(r.updated_at),
          };
        });
      },
      async listByRequester(requesterId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("help_requests")
            .select("*, masjids(name), help_request_notes(*)")
            .eq("requester_id", requesterId)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((raw): HelpRequest => {
            const r = raw as Row;
            return {
              id: String(r.id),
              requesterId,
              requesterFirstName: "You",
              createdById: String(r.created_by_id),
              needCategory: String(r.need_category) as HelpRequest["needCategory"],
              householdSize: Number(r.household_size),
              description: r.description ? String(r.description) : undefined,
              locality: String(r.locality),
              contactPhone: String(r.contact_phone),
              assignedMasjidId: String(r.assigned_masjid_id),
              assignedMasjidName: String((r.masjids as Row | null)?.name ?? "Assigned Masjid"),
              consentAt: String(r.consent_at),
              status: String(r.status) as HelpRequest["status"],
              notes: Array.isArray(r.help_request_notes)
                ? (r.help_request_notes as Row[]).map((n) => ({
                    id: String(n.id),
                    requestId: String(n.request_id),
                    authorId: String(n.author_id),
                    authorRole: "masjid_admin",
                    body: String(n.body),
                    createdAt: String(n.created_at),
                  }))
                : [],
              isDemo: Boolean(r.is_demo ?? false),
              createdAt: String(r.created_at),
              updatedAt: String(r.updated_at),
            };
          });
        });
      },
      async listByMasjid(masjidId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("help_requests")
            .select("*")
            .eq("assigned_masjid_id", masjidId)
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((raw): HelpRequest => {
            const r = raw as Row;
            return {
              id: String(r.id),
              requesterId: String(r.requester_id),
              requesterFirstName: "Family",
              createdById: String(r.created_by_id),
              needCategory: String(r.need_category) as HelpRequest["needCategory"],
              householdSize: Number(r.household_size),
              description: r.description ? String(r.description) : undefined,
              locality: String(r.locality),
              contactPhone: String(r.contact_phone),
              assignedMasjidId: masjidId,
              assignedMasjidName: "",
              consentAt: String(r.consent_at),
              status: String(r.status) as HelpRequest["status"],
              notes: [],
              isDemo: Boolean(r.is_demo ?? false),
              createdAt: String(r.created_at),
              updatedAt: String(r.updated_at),
            };
          });
        });
      },
      async updateStatus(id, status, verifiedBy) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("help_requests")
            .update({ status, ...(verifiedBy ? { verified_by: verifiedBy } : {}) })
            .eq("id", id)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            requesterId: String(r.requester_id),
            requesterFirstName: "Family",
            createdById: String(r.created_by_id),
            needCategory: String(r.need_category) as HelpRequest["needCategory"],
            householdSize: Number(r.household_size),
            locality: String(r.locality),
            contactPhone: String(r.contact_phone),
            assignedMasjidId: String(r.assigned_masjid_id),
            assignedMasjidName: "",
            consentAt: String(r.consent_at),
            status,
            notes: [],
            isDemo: false,
            createdAt: String(r.created_at),
            updatedAt: String(r.updated_at),
          };
        });
      },
      async addNote(id, authorId, _authorRole, body) {
        return withRetry(async () => {
          await sb().from("help_request_notes").insert({ request_id: id, author_id: authorId, body });
          const { data, error } = await sb().from("help_requests").select("*").eq("id", id).single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            requesterId: String(r.requester_id),
            requesterFirstName: "Family",
            createdById: String(r.created_by_id),
            needCategory: String(r.need_category) as HelpRequest["needCategory"],
            householdSize: Number(r.household_size),
            locality: String(r.locality),
            contactPhone: String(r.contact_phone),
            assignedMasjidId: String(r.assigned_masjid_id),
            assignedMasjidName: "",
            consentAt: String(r.consent_at),
            status: String(r.status) as HelpRequest["status"],
            notes: [],
            isDemo: false,
            createdAt: String(r.created_at),
            updatedAt: String(r.updated_at),
          };
        });
      },
      async withdrawAndDelete(id) {
        await withRetry(async () => {
          const { error } = await sb().from("help_requests").delete().eq("id", id);
          if (error) throw error;
        });
      },
    },

    volunteer: {
      async register(userId, userName, input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("volunteers")
            .upsert(
              {
                user_id: userId,
                skills: input.skills,
                areas: input.areas,
                availability: { days: input.days, slots: input.slots },
                has_vehicle: input.hasVehicle,
                phone: input.phone,
                verified_by_masjid_id: input.masjidId,
                status: "pending",
              },
              { onConflict: "user_id" },
            )
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            userId,
            userName,
            skills: input.skills,
            areas: input.areas,
            availability: { days: input.days, slots: input.slots },
            hasVehicle: input.hasVehicle,
            phone: input.phone,
            status: String(r.status) as Volunteer["status"],
            verifiedByMasjidId: input.masjidId,
            paused: Boolean(r.paused),
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
      async getByUser(userId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("volunteers")
            .select("*, masjids(name), profiles(display_name)")
            .eq("user_id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!data) return null;
          const r = data as Row;
          return {
            id: String(r.id),
            userId,
            userName: String((r.profiles as Row | null)?.display_name ?? "Volunteer"),
            skills: (r.skills ?? []) as Volunteer["skills"],
            areas: (r.areas ?? []) as string[],
            availability: (r.availability ?? { days: [], slots: [] }) as Volunteer["availability"],
            hasVehicle: Boolean(r.has_vehicle),
            phone: String(r.phone),
            status: String(r.status) as Volunteer["status"],
            verifiedByMasjidId: r.verified_by_masjid_id ? String(r.verified_by_masjid_id) : undefined,
            verifiedByMasjidName: (r.masjids as Row | null)?.name
              ? String((r.masjids as Row).name)
              : undefined,
            paused: Boolean(r.paused),
            isDemo: Boolean(r.is_demo ?? false),
            createdAt: String(r.created_at),
          };
        });
      },
      async listByMasjid(masjidId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("volunteers")
            .select("*, profiles(display_name)")
            .eq("verified_by_masjid_id", masjidId);
          if (error) throw error;
          return (data ?? []).map((raw): Volunteer => {
            const r = raw as Row;
            return {
              id: String(r.id),
              userId: String(r.user_id),
              userName: String((r.profiles as Row | null)?.display_name ?? "Volunteer"),
              skills: (r.skills ?? []) as Volunteer["skills"],
              areas: (r.areas ?? []) as string[],
              availability: (r.availability ?? { days: [], slots: [] }) as Volunteer["availability"],
              hasVehicle: Boolean(r.has_vehicle),
              phone: String(r.phone),
              status: String(r.status) as Volunteer["status"],
              verifiedByMasjidId: masjidId,
              paused: Boolean(r.paused),
              isDemo: Boolean(r.is_demo ?? false),
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async updateStatus(volunteerId, status, masjidId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("volunteers")
            .update({ status, ...(masjidId ? { verified_by_masjid_id: masjidId } : {}) })
            .eq("id", volunteerId)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            userId: String(r.user_id),
            userName: "Volunteer",
            skills: (r.skills ?? []) as Volunteer["skills"],
            areas: (r.areas ?? []) as string[],
            availability: (r.availability ?? { days: [], slots: [] }) as Volunteer["availability"],
            hasVehicle: Boolean(r.has_vehicle),
            phone: String(r.phone),
            status,
            paused: Boolean(r.paused),
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
      async setPaused(volunteerId, paused) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("volunteers")
            .update({ paused })
            .eq("id", volunteerId)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            userId: String(r.user_id),
            userName: "Volunteer",
            skills: (r.skills ?? []) as Volunteer["skills"],
            areas: (r.areas ?? []) as string[],
            availability: (r.availability ?? { days: [], slots: [] }) as Volunteer["availability"],
            hasVehicle: Boolean(r.has_vehicle),
            phone: String(r.phone),
            status: String(r.status) as Volunteer["status"],
            paused,
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
    },

    task: {
      async listByVolunteer(volunteerId) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("volunteer_task_view")
            .select("*")
            .eq("volunteer_id", volunteerId);
          if (error) throw error;
          return (data ?? []).map((raw): VolunteerTask => {
            const r = raw as Row;
            return {
              id: String(r.task_id),
              masjidId: String(r.masjid_id),
              masjidName: "",
              volunteerId,
              title: String(r.title),
              recipientFirstName: r.first_name ? String(r.first_name) : undefined,
              locality: String(r.locality ?? ""),
              needCategory: r.need_category ? (String(r.need_category) as VolunteerTask["needCategory"]) : undefined,
              contactMethod: r.contact_method ? String(r.contact_method) : undefined,
              status: String(r.status) as VolunteerTask["status"],
              dueAt: r.due_at ? String(r.due_at) : undefined,
              proofPath: r.proof_path ? String(r.proof_path) : undefined,
              isDemo: false,
              createdAt: new Date().toISOString(),
            };
          });
        });
      },
      async listByMasjid(masjidId) {
        return withRetry(async () => {
          const { data, error } = await sb().from("tasks").select("*").eq("masjid_id", masjidId);
          if (error) throw error;
          return (data ?? []).map((raw): VolunteerTask => {
            const r = raw as Row;
            return {
              id: String(r.id),
              masjidId,
              masjidName: "",
              volunteerId: String(r.volunteer_id),
              title: String(r.title),
              locality: "",
              status: String(r.status) as VolunteerTask["status"],
              isDemo: false,
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async assignTask(input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("tasks")
            .insert({
              masjid_id: input.masjidId,
              volunteer_id: input.volunteerId,
              help_request_id: input.helpRequestId ?? null,
              campaign_id: input.campaignId ?? null,
              title: input.title,
              status: "assigned",
              due_at: input.dueAt ?? null,
            })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return { ...input, id: String(r.id), isDemo: false, createdAt: String(r.created_at) };
        });
      },
      async updateTaskStatus(taskId, status, proofPath) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("tasks")
            .update({ status, ...(proofPath ? { proof_path: proofPath } : {}) })
            .eq("id", taskId)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            masjidId: String(r.masjid_id),
            masjidName: "",
            volunteerId: String(r.volunteer_id),
            title: String(r.title),
            locality: "",
            status,
            proofPath: r.proof_path ? String(r.proof_path) : undefined,
            isDemo: false,
            createdAt: String(r.created_at),
          };
        });
      },
    },

    report: {
      async createReport(reporterId, targetType, targetId, targetTitle, input) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("reports")
            .insert({
              reporter_id: reporterId,
              target_type: targetType,
              target_id: targetId,
              reason: input.reason,
              note: input.note ?? null,
            })
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            reporterId,
            targetType,
            targetId,
            targetTitle,
            reason: input.reason,
            note: input.note,
            status: "open",
            createdAt: String(r.created_at),
          };
        });
      },
      async listOpen() {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("reports")
            .select("*")
            .eq("status", "open")
            .order("created_at", { ascending: false });
          if (error) throw error;
          return (data ?? []).map((raw): Report => {
            const r = raw as Row;
            return {
              id: String(r.id),
              reporterId: String(r.reporter_id),
              targetType: String(r.target_type) as Report["targetType"],
              targetId: String(r.target_id),
              targetTitle: `${String(r.target_type)} (${String(r.target_id).slice(0, 8)})`,
              reason: String(r.reason),
              note: r.note ? String(r.note) : undefined,
              status: "open",
              createdAt: String(r.created_at),
            };
          });
        });
      },
      async resolveReport(reportId, status) {
        return withRetry(async () => {
          const { data, error } = await sb()
            .from("reports")
            .update({ status })
            .eq("id", reportId)
            .select("*")
            .single();
          if (error) throw error;
          const r = data as Row;
          return {
            id: String(r.id),
            reporterId: String(r.reporter_id),
            targetType: String(r.target_type) as Report["targetType"],
            targetId: String(r.target_id),
            targetTitle: String(r.target_type),
            reason: String(r.reason),
            status,
            createdAt: String(r.created_at),
          };
        });
      },
    },

    storage: {
      async uploadImage(bucket, file) {
        return withRetry(async () => {
          const { data: userData } = await sb().auth.getUser();
          const folder = userData.user?.id ?? "anon";
          const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webp`;
          const payload =
            typeof file === "string"
              ? await (await fetch(file)).blob()
              : file;
          const { error } = await sb().storage.from(bucket).upload(path, payload, {
            contentType: "image/webp",
            upsert: false,
          });
          if (error) throw error;
          if (bucket === "verification-docs" || bucket === "task-proofs") {
            const signed = await this.getSignedUrl(bucket, path);
            return { path, url: signed };
          }
          const { data } = sb().storage.from(bucket).getPublicUrl(path);
          return { path, url: data.publicUrl };
        });
      },
      async getSignedUrl(bucket, path) {
        const { data, error } = await sb().storage.from(bucket).createSignedUrl(path, 3600);
        if (error) throw error;
        return data.signedUrl;
      },
    },

    notification: {
      async listForUser(): Promise<AppNotification[]> {
        return [];
      },
      async markRead() {},
      async markAllRead() {},
    },
  };
}
