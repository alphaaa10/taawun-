"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { IconCash, IconHanger, IconPackage } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import type { CharityCategory, DonationInfo } from "@/domain/types";
import { useCreateCampaign, useNearbyMasjids, useSession } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Chip } from "@/components/ui/primitives";
import { EmptyState } from "@/components/ui/feedback";
import { AvatarUploader } from "@/components/shared/AvatarUploader";

const ALLOWED_ROLES = new Set(["masjid_admin", "moderator", "admin", "super_admin"]);

export default function NewCampaignPage() {
  const router = useRouter();
  const { locality, lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const { data: masjids } = useNearbyMasjids(lat, lng, 100);
  const createCampaign = useCreateCampaign();
  const pushToast = useUiStore((s) => s.pushToast);

  const [charityCategory, setCharityCategory] = useState<CharityCategory>("money");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedLoc, setSelectedLoc] = useState(locality.name);
  const [masjidId, setMasjidId] = useState("");
  const [goalAmount, setGoalAmount] = useState("");
  const [deadline, setDeadline] = useState("");
  const [urgency, setUrgency] = useState<"normal" | "urgent">("normal");
  const [upiId, setUpiId] = useState("");
  const [upiName, setUpiName] = useState("");
  const [upiQrUrl, setUpiQrUrl] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [cashNote, setCashNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const role = session?.role;
  const canCreate = Boolean(role && ALLOWED_ROLES.has(role));
  const isAdmin = role === "admin" || role === "super_admin";

  if (!canCreate) {
    return (
      <div>
        <TopBar title="Start a campaign" backHref="/charity/campaigns" />
        <div className="p-4">
          <EmptyState
            title="Verified teams only"
            description="Only masjid admins, moderators, admins, and super admins can start campaigns. If you need assistance, please submit a private help request."
          />
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent, publishDirectly = false) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!session) return;

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    if (cleanTitle.length < 4) {
      setErrorMsg("Enter a campaign title (at least 4 characters).");
      return;
    }
    if (cleanDesc.length < 15) {
      setErrorMsg("Write a brief description (at least 15 characters).");
      return;
    }
    if (role === "masjid_admin" && !masjidId) {
      setErrorMsg("Please select the masjid for this campaign.");
      return;
    }
    if (!upiId.trim() && !upiQrUrl && !contactPhone.trim()) {
      setErrorMsg("Add a UPI ID, a UPI QR image, or a direct contact phone number.");
      return;
    }

    const selectedMasjid = (masjids ?? []).find((m) => m.id === masjidId);
    const donationInfoOverride: DonationInfo = {
      ...(upiId.trim() ? { upiId: upiId.trim() } : {}),
      ...(upiName.trim() ? { upiName: upiName.trim() } : {}),
      ...(upiQrUrl ? { upiQrUrl } : {}),
      ...(contactName.trim() ? { cashContactName: contactName.trim() } : {}),
      ...(contactPhone.trim()
        ? { cashContactPhone: contactPhone.trim(), cashContactWhatsapp: contactPhone.trim() }
        : {}),
      ...(cashNote.trim() ? { cashNote: cashNote.trim() } : {}),
    };

    const parsedGoal = Number(goalAmount);
    const status = isAdmin && publishDirectly ? "live" : "pending";

    try {
      await createCampaign.mutateAsync({
        masjidId: selectedMasjid?.id ?? "",
        masjidName: selectedMasjid?.name ?? "Admin verified team",
        masjidVerified: Boolean(selectedMasjid),
        organizerId: session.userId,
        type: charityCategory === "money" ? "general" : "seasonal",
        charityCategory,
        title: cleanTitle,
        description: cleanDesc,
        locality: selectedLoc,
        goalAmount: Number.isFinite(parsedGoal) && parsedGoal > 0 ? parsedGoal : undefined,
        urgency,
        deadline: deadline ? new Date(deadline).toISOString() : undefined,
        status,
        donationInfoOverride,
      });
      pushToast(
        status === "live"
          ? "Campaign published live!"
          : "Submitted for admin validation",
        "success",
      );
      router.push("/charity/campaigns");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create campaign.");
    }
  };

  return (
    <div className="min-h-dvh pb-24">
      <TopBar
        title="Start a campaign"
        subtitle={isAdmin ? "Publish directly or save for review" : "Goes live after admin validation"}
        backHref="/charity/campaigns"
      />

      <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4 p-4">
        <Card className="space-y-4 p-4">
          <div>
            <span className="mb-2 block text-[14px] font-medium text-[var(--ink)]">
              Campaign type *
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "money" as const, label: "Money", icon: IconCash },
                { id: "clothes" as const, label: "Clothes", icon: IconHanger },
                { id: "food_supply" as const, label: "Food Supply", icon: IconPackage },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = charityCategory === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCharityCategory(opt.id)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-3 text-[13px] font-medium cursor-pointer ${
                      active
                        ? "border-[var(--indigo)] bg-[var(--powder)]/40 text-[var(--indigo)]"
                        : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
                    }`}
                  >
                    <Icon size={18} stroke={1.8} />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="camp-title" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
              Title *
            </label>
            <input
              id="camp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Winter Ration Drive"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
            />
          </div>

          <div>
            <label htmlFor="camp-desc" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
              Description *
            </label>
            <textarea
              id="camp-desc"
              rows={4}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain who this helps, what is needed, and how donations are distributed."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[15px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="camp-loc" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Locality *
              </label>
              <select
                id="camp-loc"
                value={selectedLoc}
                onChange={(e) => setSelectedLoc(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[15px]"
              >
                {APP_CONFIG.localities.map((l) => (
                  <option key={l.id} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="camp-masjid" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Masjid {role === "masjid_admin" ? "*" : "(optional)"}
              </label>
              <select
                id="camp-masjid"
                value={masjidId}
                onChange={(e) => setMasjidId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[15px]"
              >
                <option value="">No masjid (admin team)</option>
                {(masjids ?? []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="camp-goal" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Goal amount (₹, optional)
              </label>
              <input
                id="camp-goal"
                type="number"
                min={0}
                value={goalAmount}
                onChange={(e) => setGoalAmount(e.target.value)}
                placeholder="e.g. 50000"
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            </div>

            <div>
              <label htmlFor="camp-deadline" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Deadline (optional)
              </label>
              <input
                id="camp-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-[14px] font-medium text-[var(--ink)]">Urgency</span>
            <div className="flex gap-2">
              <Chip selected={urgency === "normal"} onClick={() => setUrgency("normal")}>
                Normal
              </Chip>
              <Chip selected={urgency === "urgent"} onClick={() => setUrgency("urgent")}>
                Urgent
              </Chip>
            </div>
          </div>
        </Card>

        <Card className="space-y-3 p-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--ink)]">Direct donation details</h2>
            <p className="text-[12px] text-[var(--ink-2)]">
              Taawun never handles money. Donors pay or drop off items directly with the organizer.
            </p>
          </div>
          <input
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="UPI ID (e.g. name@upi)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
          />
          <input
            value={upiName}
            onChange={(e) => setUpiName(e.target.value)}
            placeholder="Account / organizer name (optional)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
          />
          <AvatarUploader
            name={upiName || "QR"}
            value={upiQrUrl}
            onChange={setUpiQrUrl}
            label="UPI QR code image (optional)"
            hint="Upload a screenshot of your PhonePe / GPay / Paytm QR code"
            shape="rounded"
            tint="powder"
          />
          <input
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Contact person name (optional)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
          />
          <input
            type="tel"
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="Contact / WhatsApp phone (+91 ...)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
          />
          <input
            value={cashNote}
            onChange={(e) => setCashNote(e.target.value)}
            placeholder="Drop-off address or timings (optional)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
          />
        </Card>

        {errorMsg ? (
          <p role="alert" className="rounded-xl bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
            {errorMsg}
          </p>
        ) : null}

        <div className="flex gap-2">
          {isAdmin ? (
            <>
              <Button
                type="submit"
                variant="secondary"
                fullWidth
                disabled={createCampaign.isPending}
              >
                Save as pending
              </Button>
              <Button
                type="button"
                fullWidth
                disabled={createCampaign.isPending}
                onClick={(e) => handleSubmit(e, true)}
              >
                {createCampaign.isPending ? "Publishing…" : "Publish live"}
              </Button>
            </>
          ) : (
            <Button type="submit" fullWidth disabled={createCampaign.isPending}>
              {createCampaign.isPending ? "Submitting…" : "Submit for admin review"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
