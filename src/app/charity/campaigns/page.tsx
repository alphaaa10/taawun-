"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCampaigns } from "@/hooks/use-queries";
import type { CharityCategory } from "@/domain/types";
import { daysUntil, formatInr } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Card, Chip, Skeleton } from "@/components/ui/primitives";
import { Badge, EmptyState, ErrorState, VerifiedBadge } from "@/components/ui/feedback";

type FilterId = "all" | CharityCategory | "completed";

const CAT_LABELS: Record<CharityCategory, string> = {
  money: "Money",
  clothes: "Clothes",
  food_supply: "Food Supply",
};

function CampaignsListInner() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") as FilterId | null;
  const { data: campaigns, isLoading, isError, refetch } = useCampaigns();
  const [filter, setFilter] = useState<FilterId>(
    initialCat === "money" || initialCat === "clothes" || initialCat === "food_supply"
      ? initialCat
      : "all",
  );

  const items = (campaigns ?? []).filter((c) => {
    if (filter === "all") return true;
    if (filter === "completed") return c.status === "completed";
    return c.charityCategory === filter && c.status === "live";
  });

  return (
    <div className="pb-24">
      <TopBar title="Campaigns" backHref="/charity" />
      <div className="space-y-4 p-4">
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
                      <VerifiedBadge kind="campaign" label="Verified masjid" />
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
