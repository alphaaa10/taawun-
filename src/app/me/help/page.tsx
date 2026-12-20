"use client";

import React from "react";
import Link from "next/link";
import { useMyHelpRequests, useSession, useWithdrawHelpRequest } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Skeleton } from "@/components/ui/primitives";
import { Badge, EmptyState } from "@/components/ui/feedback";

export default function MyHelpRequestsPage() {
  const { data: session } = useSession();
  const { data: items, isLoading } = useMyHelpRequests(session?.userId);
  const withdraw = useWithdrawHelpRequest();
  const pushToast = useUiStore((s) => s.pushToast);

  return (
    <div className="pb-24">
      <TopBar
        title="My help requests"
        backHref="/me"
        right={
          <Link href="/charity/need-help">
            <Button size="sm">New request</Button>
          </Link>
        }
      />
      <div className="space-y-3 p-4">
        {!session ? (
          <EmptyState title="Sign in to view your private help requests." />
        ) : isLoading ? (
          <Skeleton className="h-28 rounded-2xl" />
        ) : (items?.length ?? 0) === 0 ? (
          <EmptyState
            title="No active help requests."
            description="Everything you submit stays strictly between you and the masjid you choose."
          />
        ) : (
          items!.map((r) => (
            <Card key={r.id} className="space-y-2.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold capitalize text-[var(--ink)]">
                  {r.needCategory.replace("_", " ")}
                </span>
                <Badge variant={r.status === "fulfilled" ? "open" : "neutral"}>
                  {r.status.replace("_", " ")}
                </Badge>
              </div>
              <p className="text-[13px] text-[var(--ink-2)]">
                Assigned to: {r.assignedMasjidName} · {r.locality}
              </p>
              {r.notes.length > 0 ? (
                <div className="rounded-xl bg-[var(--page)] p-2.5 text-[13px] text-[var(--ink-2)]">
                  {r.notes[r.notes.length - 1]?.body}
                </div>
              ) : null}
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await withdraw.mutateAsync({ id: r.id, requesterId: session.userId });
                  pushToast("Request withdrawn and deleted immediately.", "info");
                }}
              >
                Withdraw & delete data
              </Button>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
