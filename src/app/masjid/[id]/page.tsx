"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { IconBell, IconBellFilled, IconHeartHandshake, IconMapPin, IconSettings, IconShare } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import { useAnnouncements, useFollows, useMasjid, useSession, useToggleFollow } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { formatTime12h } from "@/lib/hours";
import { formatRelativeDays } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, IconButton, Skeleton, Avatar } from "@/components/ui/primitives";
import { Badge, CallButton, DirectionsButton, ErrorState, VerifiedBadge } from "@/components/ui/feedback";
import { LocationCard } from "@/components/shared/LocationCard";

const PRAYER_NAMES: Record<string, string> = {
  fajr: "Fajr",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
  jumuah: "Jumu’ah",
  eid: "Eid",
};

export default function MasjidDetailPage() {
  const params = useParams<{ id: string }>();
  const { lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const primaryMasjidId = useUiStore((s) => s.primaryMasjidId);
  const setPrimaryMasjidId = useUiStore((s) => s.setPrimaryMasjidId);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const { data: masjid, isLoading, isError, refetch } = useMasjid(params.id, lat, lng);
  const { data: announcements } = useAnnouncements({ masjidId: params.id });
  const { data: follows } = useFollows(session?.userId);
  const toggleFollow = useToggleFollow();
  const [renderNowMs] = useState(() => Date.now());

  if (isLoading) {
    return (
      <div>
        <TopBar title="Masjid" backHref="/masjid" />
        <div className="space-y-4 p-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !masjid) {
    return (
      <div>
        <TopBar title="Masjid" backHref="/masjid" />
        <div className="p-4"><ErrorState onRetry={() => refetch()} /></div>
      </div>
    );
  }

  const isPrimary = primaryMasjidId === masjid.id;
  const isFollowing = (follows ?? []).some((f) => f.targetType === "masjid" && f.targetId === masjid.id);
  const isAdmin = Boolean(
    session &&
      (session.role === "masjid_admin" ||
        session.role === "moderator" ||
        session.role === "admin" ||
        session.role === "super_admin" ||
        masjid.adminUserIds.includes(session.userId)),
  );

  const daysSinceUpdate = Math.floor((renderNowMs - new Date(masjid.updatedAt).getTime()) / 86400000);
  const isStale = daysSinceUpdate > APP_CONFIG.jamaatStaleWarningDays;

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: masjid.name, text: masjid.addressText, url });
        return;
      } catch {
        // fallback
      }
    }
    await navigator.clipboard?.writeText(url);
    pushToast("Link copied", "success");
  };

  return (
    <div className="pb-28">
      <TopBar
        title={masjid.name}
        backHref="/masjid"
        right={
          <>
            <IconButton
              label={isFollowing ? "Unfollow masjid" : "Follow masjid"}
              onClick={() => {
                if (!session) {
                  setAuthSheetOpen(true);
                  return;
                }
                toggleFollow.mutate({ userId: session.userId, targetType: "masjid", targetId: masjid.id });
                pushToast(isFollowing ? "Unfollowed masjid" : "Following announcements", "info");
              }}
            >
              {isFollowing ? <IconBellFilled size={20} className="text-[var(--indigo)]" /> : <IconBell size={20} stroke={1.8} />}
            </IconButton>
            <IconButton label="Share" onClick={handleShare}>
              <IconShare size={20} stroke={1.8} />
            </IconButton>
          </>
        }
      />

      <div className="space-y-4 p-4">
        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {masjid.verified ? <VerifiedBadge kind="masjid" verifiedAt={masjid.verifiedAt} /> : null}
            {isPrimary ? <Badge variant="open">My masjid</Badge> : null}
            {masjid.isDemo ? <Badge variant="demo">Demo</Badge> : null}
          </div>
          <div className="flex items-center gap-3">
            <Avatar name={masjid.name} src={masjid.photoUrl} tint="mint" size="md" className="!rounded-2xl shrink-0" />
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">{masjid.name}</h2>
          </div>
          <p className="flex items-start gap-2 text-[14px] text-[var(--ink-2)]">
            <IconMapPin size={17} stroke={1.8} className="mt-0.5 shrink-0 text-[var(--indigo)]" />
            <span>{masjid.addressText}</span>
          </p>
          <div className="flex gap-2">
            <Button
              variant={isPrimary ? "secondary" : "primary"}
              fullWidth
              onClick={() => {
                setPrimaryMasjidId(masjid.id);
                pushToast("Set as your masjid for prayer countdowns", "success");
              }}
            >
              {isPrimary ? "My masjid ✓" : "Set as my masjid"}
            </Button>
            <DirectionsButton lat={masjid.lat} lng={masjid.lng} label={masjid.name} />
          </div>
        </Card>

        {/* Jamaat table */}
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">Jamaat timings</h3>
            <span className="text-[12px] text-[var(--ink-2)]">
              Updated {formatRelativeDays(masjid.updatedAt)}
            </span>
          </div>

          {isStale ? (
            <div className="rounded-xl bg-[var(--cream)] p-3 text-[13px] text-[var(--cream-ink)]">
              Last updated {daysSinceUpdate} days ago — may be outdated, please confirm locally.
            </div>
          ) : null}

          <ul className="divide-y divide-[var(--border)]">
            {masjid.jamaatTimes.map((entry) => (
              <li key={entry.id} className="flex min-h-10 items-center justify-between py-2 text-[15px]">
                <span className="text-[var(--ink)]">{PRAYER_NAMES[entry.prayer] ?? entry.prayer}</span>
                <span className="text-end tabular-nums text-[var(--ink)]">
                  {entry.khutbahTime ? (
                    <span className="me-2 text-[12px] text-[var(--ink-2)]">
                      Khutbah {formatTime12h(entry.khutbahTime)}
                    </span>
                  ) : null}
                  <span className="font-semibold">{formatTime12h(entry.time)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Facilities */}
        <Card className="space-y-2.5 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">Facilities</h3>
          <div className="flex flex-wrap gap-2">
            {masjid.facilities.map((f) => (
              <Badge key={f} variant="neutral">
                {f.replace("_", " ")}
              </Badge>
            ))}
          </div>
        </Card>

        {/* Location */}
        <Card className="space-y-3 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">Location</h3>
          <LocationCard
            lat={masjid.lat}
            lng={masjid.lng}
            addressText={masjid.addressText}
            placeName={masjid.name}
            googleMapsUrl={masjid.googleMapsUrl}
          />
        </Card>

        {/* Contact (only if committee allows) */}
        {masjid.showCommitteeContact && masjid.phones[0] ? (
          <Card className="flex items-center justify-between gap-3 p-4">
            <div>
              <div className="text-[14px] font-semibold text-[var(--ink)]">Committee contact</div>
              <div className="text-[13px] text-[var(--ink-2)]">{masjid.phones[0]}</div>
            </div>
            <CallButton phone={masjid.phones[0]} variant="secondary" />
          </Card>
        ) : null}

        {/* Announcements */}
        {(announcements?.length ?? 0) > 0 ? (
          <Card className="space-y-2.5 p-4">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">Recent notices</h3>
            <div className="space-y-2">
              {announcements!.slice(0, 3).map((a) => (
                <div key={a.id} className="rounded-xl bg-[var(--page)] p-3 text-[13px]">
                  <div className="font-semibold text-[var(--ink)]">{a.title}</div>
                  <div className="mt-0.5 text-[var(--ink-2)]">{a.body}</div>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <Link href={`/charity/give/${masjid.id}`}>
            <Button fullWidth variant="subtle">
              <IconHeartHandshake size={18} stroke={1.8} />
              Donate to general sadqa fund
            </Button>
          </Link>
          {isAdmin ? (
            <Link href={`/masjid/${masjid.id}/manage`}>
              <Button fullWidth variant="secondary">
                <IconSettings size={18} stroke={1.8} />
                Manage masjid (admin)
              </Button>
            </Link>
          ) : (
            <Link href={`/masjid/claim/${masjid.id}`}>
              <Button fullWidth variant="ghost">
                Are you on this committee? Claim this masjid
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
