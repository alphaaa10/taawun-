"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useCampaigns } from "@/hooks/use-queries";
import { daysUntil, formatInr } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Card, Chip, Skeleton } from "@/components/ui/primitives";
import { Badge, ErrorState, VerifiedBadge } from "@/components/ui/feedback";

export default function CampaignsListPage() {
  const { data: campaigns, isLoading, isError, refetch } = useCampaigns();
  const [filter, setFilter] = useState<"all" | "general" | "family_need" | "seasonal" | "completed">("all");

  const items = (campaigns ?? []).filter((c) => {
    if (filter === "all") return true;
    if (filter === "completed") return c.status === "completed";
    return c.type === filter && c.status === "live";
  });

  return (
    <div className="pb-24">
      <TopBar title="Campaigns" backHref="/charity" />
      <div className="space-y-4 p-4">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: "all", label: "All" },
            { id: "seasonal", label: "Seasonal" },
            { id: "family_need", label: "Family need" },
            { id: "general", label: "General" },
            { id: "completed", label: "Completed" },
          ].map((f) => (
            <Chip key={f.id} selected={filter === f.id} onClick={() => setFilter(f.id as typeof filter)}>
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
        ) : (
          <div className="space-y-3">
            {items.map((c) => {
              const left = c.deadline ? daysUntil(c.deadline) : undefined;
              return (
                <Link key={c.id} href={`/charity/campaigns/${c.id}`} className="block">
                  <Card className="space-y-2 p-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VerifiedBadge kind="campaign" label="Verified masjid" />
                      {c.status === "completed" ? <Badge variant="open">Completed</Badge> : null}
                      {c.urgency === "urgent" && c.status === "live" ? (
                        <Badge variant="urgent">Urgent</Badge>
                      ) : null}
                    </div>
                    <h2 className="text-[16px] font-semibold text-[var(--ink)]">{c.title}</h2>
                    <p className="text-[13px] text-[var(--ink-2)]">
                      {c.masjidName} · {c.locality}
                    </p>
                    <div className="flex items-center justify-between pt-1 text-[13px]">
                      <span className="font-semibold text-[var(--ink)]">
                        {formatInr(c.confirmedAmount)} confirmed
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
