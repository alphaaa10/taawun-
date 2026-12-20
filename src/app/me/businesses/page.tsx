"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useDeleteBusiness, useMyBusinesses, useSession } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Skeleton } from "@/components/ui/primitives";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { Dialog } from "@/components/ui/overlays";

export default function MyBusinessesPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { data: items, isLoading } = useMyBusinesses(session?.userId);
  const delBiz = useDeleteBusiness();
  const pushToast = useUiStore((s) => s.pushToast);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <div className="pb-24">
      <TopBar
        title="My businesses"
        backHref="/me"
        right={
          <Link href="/business/new">
            <Button size="sm">
              <IconPlus size={16} stroke={2} />
              Add
            </Button>
          </Link>
        }
      />

      <div className="space-y-3 p-4">
        {!session ? (
          <EmptyState title="Sign in to view your listings." />
        ) : isLoading ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : (items?.length ?? 0) === 0 ? (
          <EmptyState
            title="You haven’t listed a business yet."
            description="Share your shop or service with neighbours in under 3 minutes."
            actionLabel="Add a business"
            onAction={() => router.push("/business/new")}
          />
        ) : (
          items!.map((biz) => (
            <Card key={biz.id} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-[16px] font-semibold text-[var(--ink)]">{biz.name}</h2>
                  <p className="text-[13px] text-[var(--ink-2)]">{biz.locality}</p>
                </div>
                <Badge
                  variant={
                    biz.status === "live"
                      ? "open"
                      : biz.status === "rejected" || biz.status === "suspended"
                        ? "urgent"
                        : "neutral"
                  }
                >
                  {biz.status}
                </Badge>
              </div>
              {biz.rejectionReason ? (
                <p className="rounded-xl bg-[var(--danger-bg)] p-2.5 text-[12px] text-[var(--danger)]">
                  {biz.rejectionReason}
                </p>
              ) : null}
              <div className="flex gap-2">
                <Link href={`/business/${biz.id}/edit`} className="flex-1">
                  <Button fullWidth size="sm" variant="secondary">
                    {biz.status === "rejected" ? "Edit & resubmit" : "Edit"}
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => setConfirmId(biz.id)} aria-label="Delete listing">
                  <IconTrash size={17} stroke={1.8} className="text-[var(--danger)]" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>

      <Dialog open={Boolean(confirmId)} onClose={() => setConfirmId(null)} title="Delete listing?">
        <div className="space-y-4">
          <p className="text-[14px] text-[var(--ink-2)]">
            This will remove the listing from search results. You can always add a new listing later.
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              fullWidth
              onClick={async () => {
                if (!confirmId || !session) return;
                await delBiz.mutateAsync({ id: confirmId, ownerId: session.userId });
                setConfirmId(null);
                pushToast("Listing removed", "info");
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
