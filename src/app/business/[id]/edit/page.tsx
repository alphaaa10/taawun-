"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useBusiness, useSession, useUpdateBusiness } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Skeleton } from "@/components/ui/primitives";
import { ErrorState } from "@/components/ui/feedback";
import { HoursEditor } from "@/components/shared/HoursEditor";
import { AvatarUploader } from "@/components/shared/AvatarUploader";
import type { WeeklyHours } from "@/domain/types";

export default function EditBusinessPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const { data: biz, isLoading, isError, refetch } = useBusiness(params.id);
  const updateBiz = useUpdateBusiness();
  const pushToast = useUiStore((s) => s.pushToast);

  const [name, setName] = useState<string | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [addressText, setAddressText] = useState<string | null>(null);
  const [googleMapsUrl, setGoogleMapsUrl] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [hours, setHours] = useState<WeeklyHours | null>(null);

  const curName = name ?? biz?.name ?? "";
  const curDesc = description ?? biz?.description ?? "";
  const curPhone = phone ?? biz?.phone ?? "";
  const curAddress = addressText ?? biz?.addressText ?? "";
  const curGoogleMapsUrl = googleMapsUrl ?? biz?.googleMapsUrl ?? "";
  const curLogoUrl = logoUrl ?? biz?.logoUrl ?? "";
  const curHours = hours ?? biz?.hours ?? null;

  if (isLoading) {
    return (
      <div>
        <TopBar title="Edit listing" backHref="/me/businesses" />
        <div className="p-4"><Skeleton className="h-48 rounded-2xl" /></div>
      </div>
    );
  }

  if (isError || !biz) {
    return (
      <div>
        <TopBar title="Edit listing" backHref="/me/businesses" />
        <div className="p-4"><ErrorState onRetry={() => refetch()} /></div>
      </div>
    );
  }

  const handleSave = async (resubmit = false) => {
    if (!session) return;
    await updateBiz.mutateAsync({
      id: biz.id,
      ownerId: session.userId,
      input: {
        name: curName,
        description: curDesc,
        phone: curPhone,
        addressText: curAddress,
        googleMapsUrl: curGoogleMapsUrl,
        ...(logoUrl !== null ? { logoUrl } : {}),
        ...(curHours ? { hours: curHours } : {}),
      },
      resubmit,
    });
    pushToast(resubmit ? "Resubmitted for review" : "Changes saved", "success");
    router.push("/me/businesses");
  };

  return (
    <div className="pb-24">
      <TopBar title="Edit listing" backHref="/me/businesses" />
      <div className="space-y-4 p-4">
        {biz.status === "rejected" && biz.rejectionReason ? (
          <div className="rounded-xl bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
            <strong>Changes requested:</strong> {biz.rejectionReason}
          </div>
        ) : null}
        <Card className="space-y-4 p-4">
          <AvatarUploader
            name={curName || "B"}
            value={curLogoUrl}
            onChange={setLogoUrl}
            label="Business logo"
            hint="Square logo shown on search cards and your listing header"
            shape="rounded"
            tint="powder"
          />
          <input
            value={curName}
            onChange={(e) => setName(e.target.value)}
            placeholder="Business name"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />
          <textarea
            rows={4}
            maxLength={300}
            value={curDesc}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-strong)] p-3 text-[15px]"
          />
          <input
            type="tel"
            value={curPhone}
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />
          <input
            value={curAddress}
            onChange={(e) => setAddressText(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />
          <input
            type="url"
            value={curGoogleMapsUrl}
            onChange={(e) => setGoogleMapsUrl(e.target.value)}
            placeholder="Google Business Profile / Maps link (optional)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />
        </Card>
        {curHours ? (
          <Card className="p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-[var(--ink)]">Hours</h2>
            <HoursEditor value={curHours} onChange={setHours} />
          </Card>
        ) : null}
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={() => handleSave(false)} disabled={updateBiz.isPending}>
            Save changes
          </Button>
          {(biz.status === "draft" || biz.status === "rejected") ? (
            <Button fullWidth onClick={() => handleSave(true)} disabled={updateBiz.isPending}>
              Edit & resubmit
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
