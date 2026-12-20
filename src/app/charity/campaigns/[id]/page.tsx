"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { IconBell, IconBellFilled, IconFlag, IconShare } from "@tabler/icons-react";
import { useCampaign, useFollows, useSession, useToggleFollow } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { daysUntil, formatInr, formatRelativeDays } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, IconButton, Skeleton } from "@/components/ui/primitives";
import { Badge, ErrorState, VerifiedBadge } from "@/components/ui/feedback";
import { ReportDialog } from "@/components/shared/ReportDialog";

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const { data: camp, isLoading, isError, refetch } = useCampaign(params.id);
  const { data: follows } = useFollows(session?.userId);
  const toggleFollow = useToggleFollow();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);
  const [reportOpen, setReportOpen] = useState(false);

  const isFollowing = Boolean(
    camp && (follows ?? []).some((f) => f.targetType === "campaign" && f.targetId === camp.id),
  );

  if (isLoading) {
    return (
      <div>
        <TopBar title="Campaign" backHref="/charity" />
        <div className="space-y-4 p-4">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !camp) {
    return (
      <div>
        <TopBar title="Campaign" backHref="/charity" />
        <div className="p-4"><ErrorState onRetry={() => refetch()} /></div>
      </div>
    );
  }

  const isClosed = camp.status === "completed" || camp.status === "closed" || (camp.deadline ? daysUntil(camp.deadline) < 0 : false);
  const pct = camp.goalAmount
    ? Math.min(100, Math.round((camp.confirmedAmount / camp.goalAmount) * 100))
    : undefined;

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: camp.title, text: camp.description, url });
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
        title="Campaign details"
        backHref="/charity"
        right={
          <>
            <IconButton
              label={isFollowing ? "Unfollow campaign" : "Follow for updates"}
              onClick={() => {
                if (!session) {
                  setAuthSheetOpen(true);
                  return;
                }
                toggleFollow.mutate({
                  userId: session.userId,
                  targetType: "campaign",
                  targetId: camp.id,
                });
                pushToast(isFollowing ? "Unfollowed campaign" : "Following updates", "info");
              }}
            >
              {isFollowing ? (
                <IconBellFilled size={20} className="text-[var(--indigo)]" />
              ) : (
                <IconBell size={20} stroke={1.8} />
              )}
            </IconButton>
            <IconButton label="Share" onClick={handleShare}>
              <IconShare size={20} stroke={1.8} />
            </IconButton>
            <IconButton label="Report" onClick={() => setReportOpen(true)}>
              <IconFlag size={19} stroke={1.8} />
            </IconButton>
          </>
        }
      />

      <div className="space-y-4 p-4">
        {camp.coverUrl ? (
          <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--cream)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={camp.coverUrl} alt={camp.title} className="h-full w-full object-cover" />
          </div>
        ) : null}

        <Card className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <VerifiedBadge kind="campaign" label="Verified masjid" />
            {isClosed ? <Badge variant="open">Completed</Badge> : null}
            {camp.urgency === "urgent" && !isClosed ? <Badge variant="urgent">Urgent</Badge> : null}
            {camp.isDemo ? <Badge variant="demo">Demo</Badge> : null}
          </div>

          <h2 className="text-[20px] font-semibold leading-snug text-[var(--ink)]">{camp.title}</h2>
          <Link href={`/masjid/${camp.masjidId}`} className="text-[14px] font-medium text-[var(--indigo)]">
            {camp.masjidName} · {camp.locality}
          </Link>
          <p className="text-[15px] leading-relaxed text-[var(--ink-2)]">{camp.description}</p>

          <div className="rounded-xl bg-[var(--blush)]/70 p-3.5">
            {pct !== undefined && camp.goalAmount ? (
              <div className="mb-2 h-2.5 w-full overflow-hidden rounded-full bg-white/80">
                <div className="h-full rounded-full bg-[var(--blush-ink)]" style={{ width: `${pct}%` }} />
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div className="text-[18px] font-semibold text-[var(--ink)]">
                  {formatInr(camp.confirmedAmount)}
                </div>
                <div className="text-[12px] text-[var(--blush-ink)]">
                  Confirmed by organizer only
                </div>
              </div>
              {camp.goalAmount ? (
                <div className="text-end text-[13px] text-[var(--ink-2)]">
                  Goal {formatInr(camp.goalAmount)} ({pct}%)
                </div>
              ) : null}
            </div>
          </div>
        </Card>

        {/* Updates timeline (items only, never faces) */}
        <Card className="space-y-3 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">Updates timeline</h3>
          {camp.updates.length === 0 ? (
            <p className="text-[14px] text-[var(--ink-2)]">
              No updates posted yet. Follow this campaign to hear when items are delivered.
            </p>
          ) : (
            <div className="space-y-4">
              {camp.updates.map((upd) => (
                <div key={upd.id} className="space-y-2 border-s-2 border-[var(--sage)] ps-3">
                  <div className="text-[12px] text-[var(--ink-2)]">{formatRelativeDays(upd.createdAt)}</div>
                  <p className="text-[14px] text-[var(--ink)]">{upd.body}</p>
                  {upd.photoPaths.map((src, i) => (
                    <div key={i} className="aspect-[16/9] overflow-hidden rounded-xl border border-[var(--border)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="Delivered items update" loading="lazy" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Sticky Give button */}
      {!isClosed ? (
        <div className="fixed bottom-16 start-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-[var(--border)] bg-[var(--surface)]/95 p-3 backdrop-blur-sm">
          <Link href={`/charity/give/${camp.id}`}>
            <Button fullWidth size="lg">
              Give directly to masjid
            </Button>
          </Link>
        </div>
      ) : null}

      <ReportDialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="campaign"
        targetId={camp.id}
        targetTitle={camp.title}
      />
    </div>
  );
}
