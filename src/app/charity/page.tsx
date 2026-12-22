"use client";

import React from "react";
import Link from "next/link";
import {
  IconCalculator,
  IconCash,
  IconFriends,
  IconHanger,
  IconPackage,
  IconShieldHeart,
} from "@tabler/icons-react";
import { useCampaigns } from "@/hooks/use-queries";
import type { CharityCategory } from "@/domain/types";
import { daysUntil, formatInr } from "@/lib/format";
import { Card, Skeleton, Tile } from "@/components/ui/primitives";
import { Badge, ErrorState, VerifiedBadge } from "@/components/ui/feedback";

const CHARITY_CATEGORIES: Array<{
  id: CharityCategory;
  label: string;
  sub: string;
  tint: "powder" | "blush" | "mint";
  icon: typeof IconCash;
}> = [
  {
    id: "money",
    label: "Money",
    sub: "Education & Sadqa funds",
    tint: "powder",
    icon: IconCash,
  },
  {
    id: "clothes",
    label: "Clothes",
    sub: "Clean outfits & blankets",
    tint: "blush",
    icon: IconHanger,
  },
  {
    id: "food_supply",
    label: "Food Supply",
    sub: "Monthly ration kits",
    tint: "mint",
    icon: IconPackage,
  },
];

const CAT_BADGE: Record<CharityCategory, string> = {
  money: "Money",
  clothes: "Clothes",
  food_supply: "Food Supply",
};

export default function CharityHubPage() {
  const { data: campaigns, isLoading, isError, refetch } = useCampaigns();
  const active = (campaigns ?? []).filter((c) => c.status === "live");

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
          Choose how you’d like to help: Money, Clothes, or Food Supply. Taawun never handles money.
        </p>
      </section>

      {/* 3 core charity categories: Money, Clothes, Food Supply */}
      <section className="space-y-2.5" aria-label="Charity categories">
        <div className="grid grid-cols-3 gap-2.5">
          {CHARITY_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const count = active.filter((c) => c.charityCategory === cat.id).length;
            return (
              <Link key={cat.id} href={`/charity/campaigns?cat=${cat.id}`} className="block">
                <Card className="flex h-full flex-col items-center p-3 text-center transition-transform duration-150 active:scale-[0.98] hover:border-[var(--border-strong)]">
                  <Tile tint={cat.tint} className="h-10 w-10">
                    <Icon size={20} stroke={1.8} />
                  </Tile>
                  <div className="mt-2 text-[14px] font-semibold text-[var(--ink)]">{cat.label}</div>
                  <div className="mt-0.5 text-[11px] leading-tight text-[var(--ink-2)]">
                    {count > 0 ? `${count} active` : cat.sub}
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Helpful actions */}
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { href: "/charity/need-help", label: "I need help", icon: IconShieldHeart, tint: "cream" as const },
          { href: "/charity/volunteer", label: "Volunteer", icon: IconFriends, tint: "mint" as const },
          { href: "/charity/zakat", label: "Zakat calc", icon: IconCalculator, tint: "powder" as const },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="block">
              <Card className="flex h-full flex-col items-center p-3 text-center transition-transform duration-150 active:scale-[0.98] hover:border-[var(--border-strong)]">
                <Tile tint={item.tint} className="h-9 w-9">
                  <Icon size={18} stroke={1.7} />
                </Tile>
                <span className="mt-2 text-[12px] font-medium text-[var(--ink)]">{item.label}</span>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Campaigns grouped preview across Money, Clothes, Food Supply */}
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
            {active.map((c) => {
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
                        <VerifiedBadge kind="campaign" label="Verified masjid" />
                        {left !== undefined && left > 0 ? (
                          <span className="ms-auto text-[12px] text-[var(--ink-2)]">{left}d left</span>
                        ) : null}
                      </div>
                      <h3 className="text-[16px] font-semibold text-[var(--ink)]">{c.title}</h3>
                      <p className="text-[13px] text-[var(--ink-2)] line-clamp-2">{c.description}</p>
                      <p className="text-[12px] text-[var(--ink-2)]">
                        {c.masjidName} · {c.locality}
                      </p>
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
          <li>Pick Money, Clothes, or Food Supply.</li>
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
