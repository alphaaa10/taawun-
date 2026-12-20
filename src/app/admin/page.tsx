"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { repos } from "@/data";
import {
  useClaims,
  useModerateBusiness,
  useModerateClaim,
  useOpenReports,
  usePendingBusinesses,
  useResolveReport,
  useSession,
} from "@/hooks/use-queries";
import type { Profile } from "@/domain/types";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, SegmentedControl, Skeleton } from "@/components/ui/primitives";
import { Badge, EmptyState } from "@/components/ui/feedback";

export default function AdminQueuePage() {
  const qc = useQueryClient();
  const { data: session } = useSession();
  const { data: pendingBiz, isLoading: bizLoading } = usePendingBusinesses();
  const { data: claims, isLoading: claimsLoading } = useClaims();
  const { data: reports, isLoading: repLoading } = useOpenReports();

  const isSuperAdmin = session?.role === "super_admin";
  const allowed =
    session?.role === "moderator" ||
    session?.role === "admin" ||
    isSuperAdmin;

  const { data: users } = useQuery({
    queryKey: ["adminProfiles"],
    queryFn: () => repos.profile.listAllProfiles(),
    enabled: isSuperAdmin,
  });

  const modBiz = useModerateBusiness();
  const modClaim = useModerateClaim();
  const resolveRep = useResolveReport();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<"businesses" | "claims" | "reports" | "roles">("businesses");

  if (!allowed) {
    return (
      <div>
        <TopBar title="Moderator queue" backHref="/me" />
        <div className="p-4">
          <EmptyState
            title="Moderator access only"
            description="Sign in with a moderator, admin, or super admin account."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24">
      <TopBar
        title={isSuperAdmin ? "Super admin console" : "Moderator queue"}
        backHref="/me"
      />
      <div className="space-y-4 p-4">
        <SegmentedControl<"businesses" | "claims" | "reports" | "roles">
          options={[
            { value: "businesses", label: `Listings (${pendingBiz?.length ?? 0})` },
            { value: "claims", label: `Claims (${(claims ?? []).filter((c) => c.status === "pending").length})` },
            { value: "reports", label: `Reports (${reports?.length ?? 0})` },
            ...(isSuperAdmin ? [{ value: "roles" as const, label: "Roles" }] : []),
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "businesses" ? (
          bizLoading ? (
            <Skeleton className="h-32 rounded-2xl" />
          ) : (pendingBiz?.length ?? 0) === 0 ? (
            <EmptyState title="No pending business listings." />
          ) : (
            <div className="space-y-3">
              {pendingBiz!.map((b) => (
                <Card key={b.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-[var(--ink)]">{b.name}</h2>
                      <p className="text-[13px] text-[var(--ink-2)]">{b.locality} · {b.phone}</p>
                    </div>
                    <Badge variant="neutral">Pending</Badge>
                  </div>
                  <p className="text-[13px] text-[var(--ink-2)]">{b.description}</p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      fullWidth
                      onClick={() =>
                        modBiz.mutate(
                          { id: b.id, decision: "live" },
                          { onSuccess: () => pushToast("Business approved & verified", "success") },
                        )
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      fullWidth
                      onClick={() =>
                        modBiz.mutate(
                          { id: b.id, decision: "rejected", reason: "Please add clearer details and resubmit." },
                          { onSuccess: () => pushToast("Listing rejected with reason", "info") },
                        )
                      }
                    >
                      Reject
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : null}

        {tab === "claims" ? (
          claimsLoading ? (
            <Skeleton className="h-32 rounded-2xl" />
          ) : (claims ?? []).filter((c) => c.status === "pending").length === 0 ? (
            <EmptyState title="No pending masjid claims." />
          ) : (
            <div className="space-y-3">
              {(claims ?? [])
                .filter((c) => c.status === "pending")
                .map((c) => (
                  <Card key={c.id} className="space-y-2.5 p-4">
                    <h2 className="font-semibold text-[var(--ink)]">{c.masjidName}</h2>
                    <p className="text-[13px] text-[var(--ink-2)]">
                      {c.userName} ({c.roleTitle}) · {c.phone}
                    </p>
                    <p className="text-[13px] text-[var(--ink-2)]">{c.note}</p>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        fullWidth
                        onClick={() =>
                          modClaim.mutate(
                            { claimId: c.id, decision: "approved" },
                            { onSuccess: () => pushToast("Masjid admin approved", "success") },
                          )
                        }
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        fullWidth
                        onClick={() =>
                          modClaim.mutate(
                            { claimId: c.id, decision: "rejected" },
                            { onSuccess: () => pushToast("Claim rejected", "info") },
                          )
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  </Card>
                ))}
            </div>
          )
        ) : null}

        {tab === "reports" ? (
          repLoading ? (
            <Skeleton className="h-32 rounded-2xl" />
          ) : (reports?.length ?? 0) === 0 ? (
            <EmptyState title="No open reports." />
          ) : (
            <div className="space-y-3">
              {reports!.map((r) => (
                <Card key={r.id} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink)]">{r.targetTitle}</span>
                    <Badge variant="urgent">{r.targetType}</Badge>
                  </div>
                  <p className="text-[13px] text-[var(--ink-2)]">
                    Reason: {r.reason}{r.note ? ` — ${r.note}` : ""}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      fullWidth
                      onClick={() =>
                        resolveRep.mutate(
                          { reportId: r.id, status: "resolved" },
                          { onSuccess: () => pushToast("Report resolved", "success") },
                        )
                      }
                    >
                      Mark resolved
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      fullWidth
                      onClick={() =>
                        resolveRep.mutate(
                          { reportId: r.id, status: "dismissed" },
                          { onSuccess: () => pushToast("Report dismissed", "info") },
                        )
                      }
                    >
                      Dismiss
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : null}

        {tab === "roles" && isSuperAdmin ? (
          <div className="space-y-3">
            <p className="text-[13px] text-[var(--ink-2)]">
              Super admin only: assign or remove moderators and admins.
            </p>
            {(users ?? []).map((u) => (
              <Card key={u.id} className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold text-[var(--ink)]">
                    {u.displayName || "Unnamed user"}
                  </div>
                  <div className="truncate text-[12px] text-[var(--ink-2)]">
                    {u.id.slice(0, 8)} · {u.areaText}
                  </div>
                </div>
                <select
                  aria-label={`Role for ${u.displayName}`}
                  value={u.role}
                  onChange={async (e) => {
                    const newRole = e.target.value as Profile["role"];
                    try {
                      await repos.profile.adminSetRole(u.id, newRole);
                      qc.invalidateQueries({ queryKey: ["adminProfiles"] });
                      pushToast(`Updated role to ${newRole}`, "success");
                    } catch (err) {
                      pushToast(err instanceof Error ? err.message : "Could not update role", "danger");
                    }
                  }}
                  className="min-h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 text-[13px]"
                >
                  <option value="user">user</option>
                  <option value="moderator">moderator</option>
                  <option value="admin">admin</option>
                  <option value="super_admin">super_admin</option>
                </select>
              </Card>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
