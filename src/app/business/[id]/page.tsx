"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  IconDotsVertical,
  IconHeart,
  IconHeartFilled,
  IconMapPin,
  IconShare,
  IconStar,
  IconStarFilled,
} from "@tabler/icons-react";
import {
  useBusiness,
  useBusinessSearch,
  useCategories,
  useCreateReview,
  useFavorites,
  useReplyReview,
  useReviews,
  useSession,
  useToggleFavorite,
} from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { formatDistanceKm } from "@/lib/geo";
import { formatTime12h, getLocalDayAndMinutes, WEEKDAY_LABELS } from "@/lib/hours";
import { formatRelativeDays } from "@/lib/format";
import type { WeekdayKey } from "@/domain/types";
import { TopBar } from "@/components/ui/navigation";
import { Avatar, Button, Card, IconButton, Skeleton } from "@/components/ui/primitives";
import {
  Badge,
  CallButton,
  DirectionsButton,
  ErrorState,
  Rating,
  VerifiedBadge,
  WhatsAppButton,
} from "@/components/ui/feedback";
import { BottomSheet } from "@/components/ui/overlays";
import { ReportDialog } from "@/components/shared/ReportDialog";
import { SafeMapView } from "@/components/shared/LeafletMap";
import { BusinessCard } from "@/components/shared/BusinessCard";

const DAYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export default function BusinessDetailPage() {
  const params = useParams<{ id: string }>();
  const { lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const { data: biz, isLoading, isError, refetch } = useBusiness(params.id, lat, lng);
  const { data: categories } = useCategories();
  const { data: reviews } = useReviews(params.id);
  const { data: favorites } = useFavorites(session?.userId);
  const toggleFav = useToggleFavorite();
  const createReview = useCreateReview();
  const replyReview = useReplyReview();

  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [stars, setStars] = useState(5);
  const [reviewBody, setReviewBody] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const catMap = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );
  const primaryCat = biz ? catMap.get(biz.categoryIds[0] ?? "") : undefined;
  const { data: similar } = useBusinessSearch({
    categoryIds: biz?.categoryIds.slice(0, 1),
    lat: biz?.lat ?? lat,
    lng: biz?.lng ?? lng,
    radiusKm: 10,
    limit: 4,
  });

  const isFav = Boolean(biz && (favorites ?? []).includes(biz.id));
  const isOwner = Boolean(biz && session && session.userId === biz.ownerId);
  const todayKey = getLocalDayAndMinutes(new Date()).dayKey;

  const handleShare = async () => {
    if (!biz) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: biz.name, text: biz.description, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard?.writeText(url);
    pushToast("Link copied", "success");
  };

  const handleToggleFav = () => {
    if (!biz) return;
    if (!session) {
      setAuthSheetOpen(true);
      return;
    }
    toggleFav.mutate({ userId: session.userId, businessId: biz.id });
    pushToast(isFav ? "Removed from saved" : "Saved to favorites", "info");
  };

  const handleSubmitReview = async () => {
    if (!biz || !session) {
      setAuthSheetOpen(true);
      return;
    }
    try {
      await createReview.mutateAsync({
        businessId: biz.id,
        userId: session.userId,
        userName: session.profile.displayName,
        input: { rating: stars, body: reviewBody.trim() },
      });
      pushToast("Thank you for your review", "success");
      setReviewBody("");
      setReviewOpen(false);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Could not save review", "danger");
    }
  };

  if (isLoading) {
    return (
      <div>
        <TopBar title="Loading…" backHref="/explore" />
        <div className="space-y-4 p-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !biz) {
    return (
      <div>
        <TopBar title="Business" backHref="/explore" />
        <div className="p-4">
          <ErrorState
            message="This listing could not be loaded."
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <TopBar
        title={biz.name}
        backHref="/explore"
        right={
          <>
            <IconButton label={isFav ? "Remove from saved" : "Save"} onClick={handleToggleFav}>
              {isFav ? (
                <IconHeartFilled size={21} className="text-[var(--blush-ink)]" />
              ) : (
                <IconHeart size={21} stroke={1.8} />
              )}
            </IconButton>
            <IconButton label="Share" onClick={handleShare}>
              <IconShare size={21} stroke={1.8} />
            </IconButton>
            <IconButton label="More options" onClick={() => setMenuOpen(true)}>
              <IconDotsVertical size={21} stroke={1.8} />
            </IconButton>
          </>
        }
      />

      <div className="space-y-4 p-4">
        {/* Attached photos gallery */}
        {biz.photos && biz.photos.length > 0 ? (
          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {biz.photos.map((photo) => (
              <div
                key={photo.id}
                className="relative aspect-[4/3] w-[260px] shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--page)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.alt || biz.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : null}

        {/* Hero */}
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <Avatar name={biz.name} src={biz.logoUrl} tint={primaryCat?.tint ?? "powder"} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {biz.verifiedAt ? <VerifiedBadge kind="business" verifiedAt={biz.verifiedAt} /> : null}
                {biz.isDemo ? <Badge variant="demo">Demo</Badge> : null}
              </div>
              <h2 className="mt-1.5 text-[20px] font-semibold leading-snug text-[var(--ink)]">
                {biz.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-[var(--ink-2)]">
                <span>{primaryCat?.name ?? "Local business"}</span>
                <span>·</span>
                <span>{formatDistanceKm(biz.distanceKm)}</span>
                <span>·</span>
                <Rating value={biz.avgRating} count={biz.reviewCount} />
              </div>
              <div className="mt-2">
                <Badge variant={biz.closesSoon ? "closes_soon" : biz.isOpenNow ? "open" : "closed"}>
                  {biz.statusLabel}
                </Badge>
              </div>
            </div>
          </div>
        </Card>

        {/* About */}
        <Card className="space-y-2 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">About</h3>
          <p className="text-[15px] leading-relaxed text-[var(--ink-2)]">{biz.description}</p>
          <div className="flex flex-wrap gap-2 pt-2">
            {biz.tags.map((tag) => (
              <Badge key={tag} variant="neutral">
                {tag === "Halal" && !biz.halalVerified ? "Halal (self-declared)" : tag}
              </Badge>
            ))}
            {biz.languages.map((lang) => (
              <Badge key={lang} variant="neutral">
                {lang}
              </Badge>
            ))}
          </div>
        </Card>

        {/* Hours */}
        <Card className="space-y-2.5 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">Hours</h3>
          {biz.hours.mode === "24h" ? (
            <p className="text-[14px] text-[var(--ink-2)]">Open 24 hours, every day.</p>
          ) : biz.hours.mode === "appointment" ? (
            <p className="text-[14px] text-[var(--ink-2)]">By appointment only. Call or WhatsApp first.</p>
          ) : (
            <ul className="space-y-1.5 text-[14px]">
              {DAYS.map((d) => {
                const sched = biz.hours.days[d];
                const isToday = d === todayKey;
                return (
                  <li
                    key={d}
                    className={`flex items-center justify-between rounded-lg px-2 py-1 ${isToday ? "bg-[var(--page)] font-semibold text-[var(--ink)]" : "text-[var(--ink-2)]"}`}
                  >
                    <span>{WEEKDAY_LABELS[d]}</span>
                    <span>
                      {sched.closed || sched.ranges.length === 0
                        ? "Closed"
                        : sched.ranges.map((r) => `${formatTime12h(r.open)}–${formatTime12h(r.close)}`).join(", ")}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Location */}
        <Card className="space-y-3 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">Location</h3>
          <div className="flex items-start gap-2 text-[14px] text-[var(--ink-2)]">
            <IconMapPin size={18} stroke={1.8} className="mt-0.5 shrink-0 text-[var(--indigo)]" />
            <div>
              <p className="text-[var(--ink)]">{biz.addressText}</p>
              {biz.landmark ? <p className="text-[13px]">{biz.landmark}</p> : null}
            </div>
          </div>
          <SafeMapView
            center={[biz.lat, biz.lng]}
            height={200}
            fallbackLabel={biz.addressText}
            markers={[{ id: biz.id, lat: biz.lat, lng: biz.lng, title: biz.name }]}
          />
          {biz.googleMapsUrl ? (
            <a
              href={biz.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[14px] font-medium text-[var(--indigo)] hover:bg-[var(--page)]"
            >
              View Google Business Profile ↗
            </a>
          ) : null}
        </Card>

        {/* Reviews */}
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">
              Reviews ({biz.reviewCount})
            </h3>
            {!isOwner ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => (session ? setReviewOpen(true) : setAuthSheetOpen(true))}
              >
                Write a review
              </Button>
            ) : null}
          </div>
          {(reviews?.length ?? 0) === 0 ? (
            <p className="text-[14px] text-[var(--ink-2)]">No reviews yet. Be the first to share a kind, honest note.</p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {reviews!.map((rev) => (
                <div key={rev.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-[var(--ink)]">{rev.userName}</span>
                    <span className="text-[12px] text-[var(--ink-2)]">{formatRelativeDays(rev.createdAt)}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) =>
                      n <= rev.rating ? (
                        <IconStarFilled key={n} size={13} className="text-[var(--champagne)]" />
                      ) : (
                        <IconStar key={n} size={13} className="text-[var(--border-strong)]" />
                      ),
                    )}
                  </div>
                  {rev.body ? <p className="mt-1.5 text-[14px] text-[var(--ink-2)]">{rev.body}</p> : null}
                  {rev.ownerReply ? (
                    <div className="mt-2 rounded-xl bg-[var(--page)] p-2.5 text-[13px] text-[var(--ink-2)]">
                      <span className="font-semibold text-[var(--ink)]">Owner reply: </span>
                      {rev.ownerReply}
                    </div>
                  ) : isOwner ? (
                    <div className="mt-2 flex gap-2">
                      <input
                        type="text"
                        placeholder="Write a polite reply…"
                        value={replyText[rev.id] ?? ""}
                        onChange={(e) => setReplyText((prev) => ({ ...prev, [rev.id]: e.target.value }))}
                        className="min-h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px]"
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const text = (replyText[rev.id] ?? "").trim();
                          if (!text || !session) return;
                          await replyReview.mutateAsync({
                            reviewId: rev.id,
                            ownerId: session.userId,
                            reply: text,
                            businessId: biz.id,
                          });
                          pushToast("Reply posted", "success");
                        }}
                      >
                        Reply
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Similar nearby */}
        {(similar?.items.filter((x) => x.id !== biz.id).length ?? 0) > 0 ? (
          <section className="space-y-2.5 pt-2">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">Similar nearby</h3>
            <div className="space-y-2.5">
              {similar!.items
                .filter((x) => x.id !== biz.id)
                .slice(0, 2)
                .map((s) => (
                  <BusinessCard key={s.id} business={s} category={catMap.get(s.categoryIds[0] ?? "")} compact />
                ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Sticky bottom action bar */}
      <div className="fixed bottom-16 start-1/2 z-30 flex w-full max-w-[480px] -translate-x-1/2 gap-2 border-t border-[var(--border)] bg-[var(--surface)]/95 p-3 backdrop-blur-sm">
        {biz.showPhone ? <CallButton phone={biz.phone} variant="primary" className="flex-1" /> : null}
        {biz.showWhatsapp && biz.whatsapp ? (
          <WhatsAppButton
            phone={biz.whatsapp}
            message={`Assalamu alaikum, I found ${biz.name} on Taawun.`}
            className="flex-1"
          />
        ) : null}
        <DirectionsButton lat={biz.lat} lng={biz.lng} label={biz.name} />
      </div>

      <BottomSheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Options">
        <div className="space-y-2">
          {isOwner ? (
            <Link href={`/business/${biz.id}/edit`} onClick={() => setMenuOpen(false)}>
              <Button fullWidth variant="secondary">
                Edit listing
              </Button>
            </Link>
          ) : (
            <Button
              fullWidth
              variant="secondary"
              onClick={() => {
                setMenuOpen(false);
                setReportOpen(true);
              }}
            >
              Report this listing
            </Button>
          )}
        </div>
      </BottomSheet>

      <BottomSheet open={reviewOpen} onClose={() => setReviewOpen(false)} title="Write a review">
        <div className="space-y-4">
          <div className="flex items-center justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} stars`}
                onClick={() => setStars(n)}
                className="p-1 cursor-pointer"
              >
                {n <= stars ? (
                  <IconStarFilled size={32} className="text-[var(--champagne)]" />
                ) : (
                  <IconStar size={32} className="text-[var(--border-strong)]" />
                )}
              </button>
            ))}
          </div>
          <textarea
            rows={4}
            maxLength={500}
            value={reviewBody}
            onChange={(e) => setReviewBody(e.target.value)}
            placeholder="Share a brief, respectful review (optional)…"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[14px]"
          />
          <Button fullWidth onClick={handleSubmitReview} disabled={createReview.isPending}>
            {createReview.isPending ? "Posting…" : "Post review"}
          </Button>
        </div>
      </BottomSheet>

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="business"
        targetId={biz.id}
        targetTitle={biz.name}
      />
    </div>
  );
}
