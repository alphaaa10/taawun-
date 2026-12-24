"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { IconCash, IconHanger, IconPackage, IconPlus } from "@tabler/icons-react";
import { useCampaigns, useSession } from "@/hooks/use-queries";
import type { CharityCategory } from "@/domain/types";
import { daysUntil, formatInr } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Card, Chip, Skeleton, Tile } from "@/components/ui/primitives";
import { Badge, EmptyState, ErrorState, VerifiedBadge } from "@/components/ui/feedback";

type FilterId = "all" | CharityCategory | "completed";

const GIVE_OPTIONS: Array<{
  id: CharityCategory;
  label: string;
  sub: string;
  tint: "powder" | "blush" | "mint";
  icon: typeof IconCash;
}> = [
  { id: "money", label: "Money", sub: "Talib-e-Ilm & funds", tint: "powder", icon: IconCash },
  { id: "clothes", label: "Clothes", sub: "Outfits & blankets", tint: "blush", icon: IconHanger },
  { id: "food_supply", label: "Food Supply", sub: "Dry ration kits", tint: "mint", icon: IconPackage },
];

const CAT_LABELS: Record<CharityCategory, string> = {
  money: "Money",
  clothes: "Clothes",
  food_supply: "Food Supply",
};

function CampaignsListInner() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") as FilterId | null;
  const { data: session } = useSession();
  const { data: campaigns, isLoading, isError, refetch } = useCampaigns();
  const canCreateCampaign =
    session?.role === "masjid_admin" ||
    session?.role === "moderator" ||
    session?.role === "admin" ||
    session?.role === "super_admin";
  const [filter, setFilter] = useState<FilterId>(
    initialCat === "money" || initialCat === "clothes" || initialCat === "food_supply"
      ? initialCat
      : "all",
  );

  const active = (campaigns ?? []).filter((c) => c.status === "live");
  const items = (campaigns ?? []).filter((c) => {
    if (filter === "all") return true;
    if (filter === "completed") return c.status === "completed";
    return c.charityCategory === filter && c.status === "live";
  });

  return (
    <div className="pb-24">
      <TopBar title="I want to give" subtitle="Choose Money, Clothes, or Food Supply" backHref="/charity" />
      <div className="space-y-4 p-4">
        {/* 3 prominent giving options inside "I want to give" */}
        {canCreateCampaign ? (
          <Link
            href="/charity/campaigns/new"
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--indigo)] px-4 text-[14px] font-medium text-white hover:bg-[var(--indigo-hover)]"
          >
            <IconPlus size={17} stroke={2} />
            Start a campaign
          </Link>
        ) : null}
        <div className="grid grid-cols-3 gap-2.5">
          {GIVE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = filter === opt.id;
            const count = active.filter((c) => c.charityCategory === opt.id).length;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(selected ? "all" : opt.id)}
                className={`flex flex-col items-center rounded-2xl border p-3 text-center transition-transform duration-150 active:scale-[0.98] cursor-pointer ${
                  selected
                    ? "border-[var(--indigo)] bg-[var(--powder)]/35"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <Tile tint={opt.tint} className="h-10 w-10">
                  <Icon size={20} stroke={1.8} />
                </Tile>
                <div className="mt-2 text-[14px] font-semibold text-[var(--ink)]">{opt.label}</div>
                <div className="mt-0.5 text-[11px] leading-tight text-[var(--ink-2)]">
                  {count} active
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: "all", label: "All" },
            { id: "money", label: "Money" },
            { id: "clothes", label: "Clothes" },
            { id: "food_supply", label: "Food Supply" },
            { id: "completed", label: "Completed" },
          ].map((f) => (
            <Chip
              key={f.id}
              selected={filter === f.id}
              onClick={() => setFilter(f.id as FilterId)}
            >
              {f.label}
            </Chip>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-36 rounded-2xl" />
            <Skeleton className="h-36 rounded-2xl" />
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : items.length === 0 ? (
          <EmptyState title="No active campaigns in this category right now." />
        ) : (
          <div className="space-y-3">
            {items.map((c) => {
              const left = c.deadline ? daysUntil(c.deadline) : undefined;
              return (
                <Link key={c.id} href={`/charity/campaigns/${c.id}`} className="block">
                  <Card className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{CAT_LABELS[c.charityCategory]}</Badge>
                      <VerifiedBadge
                        kind="campaign"
                        label={c.masjidVerified ? "Verified masjid" : "Admin verified"}
                      />
                      {c.status === "completed" ? <Badge variant="open">Completed</Badge> : null}
                      {c.urgency === "urgent" && c.status === "live" ? (
                        <Badge variant="urgent">Urgent</Badge>
                      ) : null}
                    </div>
                    <h2 className="text-[16px] font-semibold text-[var(--ink)]">{c.title}</h2>
                    <p className="text-[13px] text-[var(--ink-2)] line-clamp-2">{c.description}</p>
                    <p className="text-[12px] text-[var(--ink-2)]">
                      {c.masjidName} · {c.locality}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-[13px]">
                      <span className="font-semibold text-[var(--ink)]">
                        {c.goalAmount ? `${formatInr(c.confirmedAmount)} confirmed` : "Direct organizer support"}
                      </span>
                      <span className="text-[var(--ink-2)]">
                        {c.goalAmount ? `of ${formatInr(c.goalAmount)}` : ""}
                        {left !== undefined && left > 0 && c.status === "live" ? ` · ${left}d left` : ""}
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CampaignsListPage() {
  return (
    <Suspense fallback={<div className="p-4"><Skeleton className="h-40 rounded-2xl" /></div>}>
      <CampaignsListInner />
    </Suspense>
  );
}
