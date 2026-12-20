"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { masjidClaimSchema } from "@/domain/schemas";
import { useMasjid, useSession, useSubmitClaim } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card } from "@/components/ui/primitives";
import { ImageUploader, type UploadedImageItem } from "@/components/shared/ImageUploader";

export default function ClaimMasjidPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: masjid } = useMasjid(params.id);
  const { data: session } = useSession();
  const submitClaim = useSubmitClaim();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const [roleTitle, setRoleTitle] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<UploadedImageItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!session) {
      setAuthSheetOpen(true);
      return;
    }
    const parsed = masjidClaimSchema.safeParse({
      roleTitle,
      phone,
      note,
      proofUrl: proof[0]?.url,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Check your details.");
      return;
    }
    await submitClaim.mutateAsync({
      masjidId: params.id,
      userId: session.userId,
      userName: session.profile.displayName,
      input: parsed.data,
    });
    pushToast("Claim submitted for moderator review", "success");
    router.push(`/masjid/${params.id}`);
  };

  return (
    <div className="min-h-dvh pb-20">
      <TopBar title="Claim masjid" subtitle={masjid?.name} backHref={`/masjid/${params.id}`} />
      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <Card className="space-y-4 p-4">
          <p className="text-[14px] text-[var(--ink-2)]">
            Committee members and Imams can request admin access to update jamaat times, post announcements (including janaza), and manage charity campaigns.
          </p>
          <input
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            placeholder="Your role (e.g. Secretary, Imam, Trustee) *"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number * (e.g. +91 98200 12345)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Brief note for the moderator *"
            className="w-full rounded-xl border border-[var(--border-strong)] p-3 text-[15px]"
          />
          <ImageUploader
            label="Proof document (optional)"
            hint="Committee letter or ID (stored privately for moderator review only)."
            images={proof}
            onChange={setProof}
            maxCount={1}
          />
        </Card>
        {errorMsg ? (
          <p role="alert" className="rounded-xl bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
            {errorMsg}
          </p>
        ) : null}
        <Button type="submit" fullWidth size="lg" disabled={submitClaim.isPending}>
          {submitClaim.isPending ? "Submitting…" : "Submit claim"}
        </Button>
      </form>
    </div>
  );
}
