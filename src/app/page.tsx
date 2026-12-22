"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  IconBell,
  IconBuildingMosque,
  IconChevronRight,
  IconHeartHandshake,
  IconLogin,
  IconMapPin,
  IconRefresh,
  IconShieldCheck,
  IconTools,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import {
  useBusinessSearch,
  useCampaigns,
  useCategories,
  useFollows,
  useMasjid,
  useNotifications,
  useSession,
  useUrgentAnnouncements,
  useAnnouncements,
} from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { getGregorianDate, getHijriDate } from "@/lib/prayer";
import { formatInr, formatRelativeDays } from "@/lib/format";
import { formatDistanceKm } from "@/lib/geo";
import { useRealtimeAnnouncements } from "@/hooks/use-realtime-announcements";
import { PrayerHeroCard } from "@/components/shared/PrayerHeroCard";
import { LocationSheet } from "@/components/shared/LocationSheet";
import { SearchBar } from "@/components/ui/navigation";
import { Avatar, Card, IconButton, Skeleton, Tile } from "@/components/ui/primitives";
import { Badge, ErrorState, Rating, VerifiedBadge } from "@/components/ui/feedback";

export default function HomePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { locality, lat, lng } = useActiveLocation();
  const hijriOffset = useUiStore((s) => s.hijriOffset);
  const primaryMasjidId = useUiStore((s) => s.primaryMasjidId);
  const [locOpen, setLocOpen] = useState(false);

  const { data: session } = useSession();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  useRealtimeAnnouncements();
  const isStaff =
    session?.role === "moderator" ||
    session?.role === "admin" ||
    session?.role === "super_admin";
  const { data: myMasjid } = useMasjid(primaryMasjidId, lat, lng);
  const { data: categories } = useCategories();
  const { data: follows } = useFollows(session?.userId);
  const { data: notifications } = useNotifications(session?.userId);

  const followedMasjidIds = useMemo(
    () => (follows ?? []).filter((f) => f.targetType === "masjid").map((f) => f.targetId),
    [follows],
  );

  const { data: urgentNotices } = useUrgentAnnouncements(lat, lng, 10, followedMasjidIds);
  const {
    data: bizResult,
    isLoading: bizLoading,
    isError: bizError,
    refetch: refetchBiz,
  } = useBusinessSearch({ lat, lng, radiusKm: 10, sort: "nearest", limit: 6 });
  const { data: campaigns, isLoading: campLoading } = useCampaigns();
  const { data: announcements, isLoading: annLoading } = useAnnouncements();

  const catMap = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );

  const now = new Date();
  const hijri = getHijriDate(now, hijriOffset);
  const gregorian = getGregorianDate(now);
  const unreadCount = (notifications ?? []).filter((n) => !n.read).length;

  const activeCampaign = (campaigns ?? []).find((c) => c.status === "live");
  const liveJanaza = (urgentNotices ?? []).find((a) => a.type === "janaza");

  const firstName = session?.profile?.displayName
    ? session.profile.displayName.replace(/^Demo\s+/, "")
    : undefined;

  return (
    <div className="space-y-5 px-4 pb-24 pt-5 pt-safe">
      {/* Greeting header */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-semibold tracking-tight text-[var(--ink)]">
            {firstName ? `Assalamu alaikum, ${firstName}` : "Assalamu alaikum"}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-[var(--ink-2)]">
            <span>{hijri.formatted}</span>
            <span aria-hidden="true">·</span>
            <span>{gregorian}</span>
          </div>
          <button
            type="button"
            onClick={() => setLocOpen(true)}
            className="mt-1 inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink)] cursor-pointer hover:bg-[var(--page)]"
          >
            <IconMapPin size={13} stroke={1.9} className="text-[var(--indigo)]" />
            <span>{locality.name} ▾</span>
          </button>
          {!session ? (
            <button
              type="button"
              onClick={() => setAuthSheetOpen(true)}
              className="ms-1.5 mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--indigo)] px-3 py-1 text-[12px] font-medium text-white cursor-pointer hover:bg-[var(--indigo-hover)]"
            >
              <IconLogin size={13} stroke={2} />
              <span>Sign in</span>
            </button>
          ) : isStaff ? (
            <Link
              href="/admin"
              className="ms-1.5 mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--green-tint)] px-3 py-1 text-[12px] font-medium text-[var(--green-dark)]"
            >
              <IconShieldCheck size={13} stroke={2} />
              <span>Admin</span>
            </Link>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <IconButton label="Refresh" onClick={() => qc.invalidateQueries()}>
            <IconRefresh size={19} stroke={1.7} />
          </IconButton>
          <Link
            href="/me/notifications"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-[var(--ink)] hover:bg-[var(--grid)]/60"
          >
            <IconBell size={21} stroke={1.8} />
            {unreadCount > 0 ? (
              <span className="absolute end-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--indigo)]" />
            ) : null}
          </Link>
        </div>
      </header>

      {/* Search bar */}
      <SearchBar
        readOnly
        placeholder="Search plumber, tutor, biryani…"
        onTap={() => router.push("/explore/search")}
      />

      {/* Prayer hero card */}
      <PrayerHeroCard myMasjid={myMasjid} showQuickActions />

      {/* Urgent strip — only shown when a live janaza or emergency is within radius */}
      {liveJanaza ? (
        <Link
          href="/masjid/announcements"
          className="block rounded-2xl border border-[var(--urgent-ink)]/15 bg-[var(--urgent-bg)] p-4 text-[var(--urgent-ink)] transition-transform duration-150 active:scale-[0.99]"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[12px] font-semibold uppercase tracking-wide">
                Inna lillahi wa inna ilayhi raji’un
              </div>
              <div className="mt-1 text-[15px] font-semibold">
                {liveJanaza.title}
                {liveJanaza.deceasedName ? ` · ${liveJanaza.deceasedName}` : ""}
              </div>
              <div className="mt-0.5 text-[13px] opacity-90">
                {liveJanaza.placeText ?? liveJanaza.locality}
              </div>
            </div>
            <IconChevronRight size={20} stroke={1.8} className="shrink-0 mt-1" />
          </div>
        </Link>
      ) : null}

      {/* Quick category tiles */}
      <section aria-label="Quick access">
        <div className="grid grid-cols-4 gap-2.5">
          {[
            { href: "/explore/c/home-services", label: "Services", icon: IconTools, tint: "powder" as const },
            { href: "/explore/c/food", label: "Halal food", icon: IconToolsKitchen2, tint: "cream" as const },
            { href: "/masjid", label: "Masjids", icon: IconBuildingMosque, tint: "mint" as const },
            { href: "/charity", label: "Sadqa", icon: IconHeartHandshake, tint: "blush" as const },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <Link
                key={tile.href}
                href={tile.href}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center transition-transform duration-150 active:scale-[0.98]"
              >
                <Tile tint={tile.tint} className="h-10 w-10">
                  <Icon size={20} stroke={1.7} />
                </Tile>
                <span className="text-[12px] font-medium text-[var(--ink)]">{tile.label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Near you businesses (horizontal cards) */}
      <section className="space-y-3" aria-labelledby="home-near-heading">
        <div className="flex items-center justify-between">
          <h2 id="home-near-heading" className="text-[18px] font-semibold text-[var(--ink)]">
            Near you
          </h2>
          <Link href="/explore" className="text-[14px] font-medium text-[var(--indigo)]">
            View all
          </Link>
        </div>

        {bizLoading ? (
          <div className="flex gap-3 overflow-x-auto no-scrollbar">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-32 w-60 shrink-0 rounded-2xl" />
            ))}
          </div>
        ) : bizError ? (
          <ErrorState onRetry={() => refetchBiz()} />
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-1 no-scrollbar">
            {(bizResult?.items ?? []).map((biz) => {
              const cat = catMap.get(biz.categoryIds[0] ?? "");
              return (
                <Link key={biz.id} href={`/business/${biz.id}`} className="w-[248px] shrink-0">
                  <Card className="h-full p-3.5 hover:border-[var(--border-strong)]">
                    <div className="flex items-start gap-2.5">
                      <Avatar name={biz.name} tint={cat?.tint ?? "powder"} size="sm" />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-[15px] font-semibold text-[var(--ink)]">
                          {biz.name}
                        </h3>
                        <p className="truncate text-[12px] text-[var(--ink-2)]">
                          {cat?.name ?? "Service"} · {formatDistanceKm(biz.distanceKm)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Rating value={biz.avgRating} count={biz.reviewCount} size={13} />
                      <Badge variant={biz.isOpenNow ? "open" : "closed"}>
                        {biz.isOpenNow ? "Open now" : "Closed"}
                      </Badge>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Charity highlight (blush card) */}
      <section className="space-y-3" aria-labelledby="home-charity-heading">
        <div className="flex items-center justify-between">
          <h2 id="home-charity-heading" className="text-[18px] font-semibold text-[var(--ink)]">
            Give with trust
          </h2>
          <Link href="/charity" className="text-[14px] font-medium text-[var(--indigo)]">
            All charity
          </Link>
        </div>

        {campLoading ? (
          <Skeleton className="h-36 w-full rounded-2xl" />
        ) : activeCampaign ? (
          <Link href={`/charity/campaigns/${activeCampaign.id}`} className="block">
            <div className="rounded-2xl border border-[var(--blush-ink)]/12 bg-[var(--blush)] p-4 text-[var(--ink)]">
              <div className="flex items-center justify-between gap-2">
                <VerifiedBadge kind="campaign" label="Verified masjid" />
                <span className="text-[12px] font-medium text-[var(--blush-ink)]">
                  {activeCampaign.locality}
                </span>
              </div>
              <h3 className="mt-2.5 text-[17px] font-semibold text-[var(--ink)]">
                {activeCampaign.title}
              </h3>
              <p className="mt-0.5 text-[13px] text-[var(--blush-ink)]">
                {activeCampaign.masjidName}
              </p>
              {activeCampaign.goalAmount ? (
                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/70">
                    <div
                      className="h-full rounded-full bg-[var(--blush-ink)]"
                      style={{
                        width: `${Math.min(100, Math.round((activeCampaign.confirmedAmount / activeCampaign.goalAmount) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[12px] text-[var(--ink)]">
                    <span className="font-semibold">
                      {formatInr(activeCampaign.confirmedAmount)} confirmed
                    </span>
                    <span className="text-[var(--ink-2)]">
                      of {formatInr(activeCampaign.goalAmount)}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </Link>
        ) : null}
      </section>

      {/* Latest masjid announcements */}
      <section className="space-y-3" aria-labelledby="home-ann-heading">
        <div className="flex items-center justify-between">
          <h2 id="home-ann-heading" className="text-[18px] font-semibold text-[var(--ink)]">
            Masjid announcements
          </h2>
          <Link href="/masjid/announcements" className="text-[14px] font-medium text-[var(--indigo)]">
            View all
          </Link>
        </div>

        {annLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="space-y-2.5">
            {(announcements ?? [])
              .filter((a) => a.type !== "janaza")
              .slice(0, 3)
              .map((ann) => (
                <Link key={ann.id} href="/masjid/announcements" className="block">
                  <Card className="p-3.5 hover:border-[var(--border-strong)]">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={ann.type === "urgent" ? "urgent" : "neutral"}>
                        {ann.type}
                      </Badge>
                      <span className="text-[12px] text-[var(--ink-2)]">
                        {formatRelativeDays(ann.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-[15px] font-semibold text-[var(--ink)]">
                      {ann.title}
                    </h3>
                    <p className="mt-0.5 text-[13px] text-[var(--ink-2)] line-clamp-2">
                      {ann.body}
                    </p>
                  </Card>
                </Link>
              ))}
          </div>
        )}
      </section>

      <LocationSheet open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}
