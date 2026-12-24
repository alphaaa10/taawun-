"use client";

import React from "react";
import Link from "next/link";
import {
  IconCalculator,
  IconFriends,
  IconHeartHandshake,
  IconPlus,
  IconShieldHeart,
} from "@tabler/icons-react";
import { useCampaigns, useSession } from "@/hooks/use-queries";
import type { CharityCategory } from "@/domain/types";
import { daysUntil, formatInr } from "@/lib/format";
import { Card, Skeleton, Tile } from "@/components/ui/primitives";
import { Badge, ErrorState, VerifiedBadge } from "@/components/ui/feedback";

const CAT_BADGE: Record<CharityCategory, string> = {
  money: "Money",
  clothes: "Clothes",
  food_supply: "Food Supply",
};

export default function CharityHubPage() {
  const { data: session } = useSession();
  const { data: campaigns, isLoading, isError, refetch } = useCampaigns();
  const active = (campaigns ?? []).filter((c) => c.status === "live");
  const urgent = active.filter((c) => c.urgency === "urgent");
  const canCreateCampaign =
    session?.role === "masjid_admin" ||
    session?.role === "moderator" ||
    session?.role === "admin" ||
    session?.role === "super_admin";

  return (
    <div className="space-y-5 px-4 pb-24 pt-5 pt-safe">
      <header>
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ink)]">
          Sadqa & Charity
        </h1>
      </header>

      {/* Blush trust hero */}
      <section className="rounded-2xl border border-[var(--blush-ink)]/15 bg-[var(--blush)] p-5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-medium text-[var(--blush-ink)]">
          <IconShieldHeart size={14} stroke={1.9} />
          Direct to verified masjids
        </div>
        <h2 className="mt-2.5 text-[22px] font-semibold text-[var(--ink)]">
          Give with trust
        </h2>
        <p className="mt-1 text-[14px] text-[var(--blush-ink)]">
          Every campaign here is run by a verified masjid. Taawun never handles money.
        </p>
      </section>

      {/* Original 4 action tiles — Money / Clothes / Food Supply live inside "I want to give" */}
      <div className="grid grid-cols-2 gap-3">
        {[
          {
            href: "/charity/campaigns",
            label: "I want to give",
            sub: "Money, Clothes & Food Supply",
            icon: IconHeartHandshake,
            tint: "blush" as const,
          },
          {
            href: "/charity/need-help",
            label: "I need help",
            sub: "Private & dignified",
            icon: IconShieldHeart,
            tint: "cream" as const,
          },
          {
            href: "/charity/volunteer",
            label: "I can volunteer",
            sub: "Join local relief",
            icon: IconFriends,
            tint: "mint" as const,
          },
          {
            href: "/charity/zakat",
            label: "Zakat calculator",
            sub: "Private, on device",
            icon: IconCalculator,
            tint: "powder" as const,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="block">
              <Card className="h-full p-4 transition-transform duration-150 active:scale-[0.98] hover:border-[var(--border-strong)]">
                <Tile tint={item.tint} className="h-10 w-10">
                  <Icon size={20} stroke={1.7} />
                </Tile>
                <div className="mt-3 text-[15px] font-semibold text-[var(--ink)]">{item.label}</div>
                <div className="mt-0.5 text-[12px] text-[var(--ink-2)]">{item.sub}</div>
              </Card>
            </Link>
          );
        })}
      </div>

      {canCreateCampaign ? (
        <Link
          href="/charity/campaigns/new"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--indigo)] px-4 text-[14px] font-medium text-white hover:bg-[var(--indigo-hover)]"
        >
          <IconPlus size={18} stroke={2} />
          Start a campaign
        </Link>
      ) : null}

      {/* Urgent needs (amber accent only for genuinely urgent items) */}
      {urgent.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-[17px] font-semibold text-[var(--ink)]">Urgent needs</h2>
          {urgent.map((c) => (
            <Link key={c.id} href={`/charity/campaigns/${c.id}`} className="block">
              <div className="rounded-2xl border border-[var(--urgent-ink)]/15 bg-[var(--urgent-bg)] p-4 text-[var(--urgent-ink)]">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="urgent">Urgent · {CAT_BADGE[c.charityCategory]}</Badge>
                  <span className="text-[12px] font-medium">{c.locality}</span>
                </div>
                <h3 className="mt-2 text-[16px] font-semibold">{c.title}</h3>
                <p className="mt-0.5 text-[13px] opacity-90">{c.masjidName}</p>
              </div>
            </Link>
          ))}
        </section>
      ) : null}

      {/* Active campaigns */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-semibold text-[var(--ink)]">Active campaigns</h2>
          <Link href="/charity/campaigns" className="text-[14px] font-medium text-[var(--indigo)]">
            View all
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (
          <div className="space-y-3">
            {active.slice(0, 4).map((c) => {
              const pct = c.goalAmount
                ? Math.min(100, Math.round((c.confirmedAmount / c.goalAmount) * 100))
                : undefined;
              const left = c.deadline ? daysUntil(c.deadline) : undefined;
              return (
                <Link key={c.id} href={`/charity/campaigns/${c.id}`} className="block">
                  <Card className="overflow-hidden hover:border-[var(--border-strong)]">
                    {c.coverUrl ? (
                      <div className="aspect-[16/7] w-full overflow-hidden bg-[var(--cream)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.coverUrl}
                          alt={c.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={c.urgency === "urgent" ? "urgent" : "neutral"}>
                          {CAT_BADGE[c.charityCategory]}
                        </Badge>
                        <VerifiedBadge
                          kind="campaign"
                          label={c.masjidVerified ? "Verified masjid" : "Admin verified"}
                        />
                        {left !== undefined && left > 0 ? (
                          <span className="ms-auto text-[12px] text-[var(--ink-2)]">{left}d left</span>
                        ) : null}
                      </div>
                      <h3 className="text-[16px] font-semibold text-[var(--ink)]">{c.title}</h3>
                      <p className="text-[13px] text-[var(--ink-2)]">{c.masjidName}</p>
                      {pct !== undefined && c.goalAmount ? (
                        <div className="pt-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--blush)]">
                            <div
                              className="h-full rounded-full bg-[var(--blush-ink)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[12px]">
                            <span className="font-semibold text-[var(--ink)]">
                              {formatInr(c.confirmedAmount)} confirmed
                            </span>
                            <span className="text-[var(--ink-2)]">
                              Goal {formatInr(c.goalAmount)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[12px] font-semibold text-[var(--ink)]">
                          Tap for contact & drop-off details
                        </div>
                      )}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* How it works + disclaimer */}
      <Card className="space-y-3 bg-[var(--cream)] p-4 text-[var(--cream-ink)]">
        <h2 className="text-[16px] font-semibold text-[var(--ink)]">How it works</h2>
        <ol className="list-decimal space-y-1.5 ps-5 text-[14px] text-[var(--ink-2)]">
          <li>Tap “I want to give” and pick Money, Clothes, or Food Supply.</li>
          <li>Contact the verified masjid or organizer directly using their listed details.</li>
          <li>Optionally report your contribution so progress stays transparent.</li>
        </ol>
        <p className="border-t border-[var(--border)] pt-3 text-[12px] leading-relaxed text-[var(--cream-ink)]">
          Taawun only shares payment details. We never receive, hold, or move money. Please verify details directly with the masjid before donating.
        </p>
      </Card>
    </div>
  );
}
