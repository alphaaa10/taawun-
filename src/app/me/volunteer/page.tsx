"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMyTasks, useMyVolunteer, useSession, useUpdateTaskStatus } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { repos } from "@/data";
import { useQueryClient } from "@tanstack/react-query";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Skeleton, Switch } from "@/components/ui/primitives";
import { Badge, EmptyState, VerifiedBadge } from "@/components/ui/feedback";

export default function MyVolunteerPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const { data: vol, isLoading } = useMyVolunteer(session?.userId);
  const { data: tasks } = useMyTasks(vol?.id);
  const updateTask = useUpdateTaskStatus();
  const pushToast = useUiStore((s) => s.pushToast);

  return (
    <div className="pb-24">
      <TopBar title="My volunteer tasks" backHref="/me" />
      <div className="space-y-4 p-4">
        {!session ? (
          <EmptyState title="Sign in to view your volunteer profile." />
        ) : isLoading ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : !vol ? (
          <EmptyState
            title="You’re not registered as a volunteer yet."
            description="Sign up to support food deliveries and local community tasks."
            actionLabel="Join volunteer network"
            onAction={() => router.push("/charity/volunteer")}
          />
        ) : (
          <>
            <Card className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <div className="font-semibold text-[var(--ink)]">{vol.userName}</div>
                {vol.status === "verified" ? (
                  <VerifiedBadge kind="volunteer" />
                ) : (
                  <Badge variant="neutral">{vol.status}</Badge>
                )}
              </div>
              <p className="text-[13px] text-[var(--ink-2)]">
                Areas: {vol.areas.join(", ")} · {vol.verifiedByMasjidName ?? "Pending masjid review"}
              </p>
              <Switch
                label="Pause availability"
                description="Stop receiving new tasks while away"
                checked={vol.paused}
                onChange={async (paused) => {
                  await repos.volunteer.setPaused(vol.id, paused);
                  qc.invalidateQueries({ queryKey: ["myVolunteer"] });
                  pushToast(paused ? "Availability paused" : "Available again", "info");
                }}
              />
            </Card>

            <h2 className="text-[17px] font-semibold text-[var(--ink)]">Assigned tasks</h2>
            {(tasks?.length ?? 0) === 0 ? (
              <Card className="p-4 text-[14px] text-[var(--ink-2)]">
                No tasks assigned yet. Your masjid will reach out when help is needed.
              </Card>
            ) : (
              <div className="space-y-3">
                {tasks!.map((t) => (
                  <Card key={t.id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--ink)]">{t.title}</span>
                      <Badge variant={t.status === "done" ? "open" : "neutral"}>{t.status}</Badge>
                    </div>
                    <p className="text-[13px] text-[var(--ink-2)]">
                      {t.recipientFirstName ? `${t.recipientFirstName} · ` : ""}{t.locality}
                      {t.contactMethod ? ` · ${t.contactMethod}` : ""}
                    </p>
                    {t.status === "assigned" ? (
                      <Button
                        size="sm"
                        onClick={() => updateTask.mutate({ taskId: t.id, status: "accepted" })}
                      >
                        Accept task
                      </Button>
                    ) : t.status === "accepted" ? (
                      <Button
                        size="sm"
                        onClick={() => updateTask.mutate({ taskId: t.id, status: "done" })}
                      >
                        Mark as delivered
                      </Button>
                    ) : null}
                  </Card>
                ))}
              </div>
            )}
            <Link href="/charity/volunteer" className="block text-center text-[13px] text-[var(--indigo)]">
              Update volunteer skills & schedule
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
