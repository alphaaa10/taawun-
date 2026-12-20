"use client";

import React, { useState } from "react";
import Link from "next/link";
import { IconFlag } from "@tabler/icons-react";
import type { AnnouncementType } from "@/domain/types";
import { useAnnouncements } from "@/hooks/use-queries";
import { formatRelativeDays } from "@/lib/format";
import { TopBar } from "@/components/ui/navigation";
import { Card, Chip, IconButton, Skeleton } from "@/components/ui/primitives";
import { Badge, EmptyState, ErrorState } from "@/components/ui/feedback";
import { ReportDialog } from "@/components/shared/ReportDialog";

export default function AnnouncementsPage() {
  const [filter, setFilter] = useState<AnnouncementType | "all">("all");
  const { data: items, isLoading, isError, refetch } = useAnnouncements(
    filter === "all" ? undefined : { type: filter },
  );
  const [reportTarget, setReportTarget] = useState<{ id: string; title: string } | null>(null);

  return (
    <div className="pb-24">
      <TopBar title="Announcements" backHref="/masjid" />

      <div className="space-y-4 p-4">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: "all", label: "All" },
            { id: "janaza", label: "Janaza" },
            { id: "event", label: "Events" },
            { id: "urgent", label: "Urgent" },
            { id: "general", label: "General" },
          ].map((f) => (
            <Chip
              key={f.id}
              selected={filter === f.id}
              onClick={() => setFilter(f.id as typeof filter)}
            >
              {f.label}
            </Chip>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : (items?.length ?? 0) === 0 ? (
          <EmptyState title="No active notices right now." />
        ) : (
          <div className="space-y-3">
            {items!.map((ann) => {
              const isJanaza = ann.type === "janaza";
              return (
                <div
                  key={ann.id}
                  className={
                    isJanaza
                      ? "rounded-2xl border border-[var(--urgent-ink)]/15 bg-[var(--urgent-bg)] p-4 text-[var(--urgent-ink)]"
                      : ""
                  }
                >
                  {isJanaza ? (
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[12px] font-semibold uppercase tracking-wide">
                          Inna lillahi wa inna ilayhi raji’un
                        </span>
                        <IconButton
                          label="Report notice"
                          onClick={() => setReportTarget({ id: ann.id, title: ann.title })}
                          className="h-8 w-8 text-[var(--urgent-ink)]"
                        >
                          <IconFlag size={15} stroke={1.8} />
                        </IconButton>
                      </div>
                      <h2 className="text-[17px] font-semibold">
                        {ann.title}
                        {ann.deceasedName ? ` · ${ann.deceasedName}` : ""}
                      </h2>
                      <p className="text-[14px]">{ann.body}</p>
                      <div className="pt-1 text-[13px] opacity-90">
                        <div>{ann.placeText ?? ann.locality}</div>
                        {ann.eventAt ? (
                          <div>
                            {new Intl.DateTimeFormat("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              hour: "numeric",
                              minute: "2-digit",
                            }).format(new Date(ann.eventAt))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <Card className="space-y-2 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={ann.type === "urgent" ? "urgent" : "neutral"}>
                            {ann.type}
                          </Badge>
                          <span className="text-[12px] text-[var(--ink-2)]">
                            {formatRelativeDays(ann.createdAt)}
                          </span>
                        </div>
                        <IconButton
                          label="Report notice"
                          onClick={() => setReportTarget({ id: ann.id, title: ann.title })}
                          className="h-8 w-8"
                        >
                          <IconFlag size={15} stroke={1.8} />
                        </IconButton>
                      </div>
                      <h2 className="text-[16px] font-semibold text-[var(--ink)]">{ann.title}</h2>
                      <p className="text-[14px] text-[var(--ink-2)]">{ann.body}</p>
                      <Link
                        href={`/masjid/${ann.masjidId}`}
                        className="inline-block text-[13px] font-medium text-[var(--indigo)]"
                      >
                        {ann.masjidName}
                      </Link>
                    </Card>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {reportTarget ? (
        <ReportDialog
          open={Boolean(reportTarget)}
          onClose={() => setReportTarget(null)}
          targetType="announcement"
          targetId={reportTarget.id}
          targetTitle={reportTarget.title}
        />
      ) : null}
    </div>
  );
}
