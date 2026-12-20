"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { IconCheck, IconLock } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import type { NeedCategory } from "@/domain/types";
import { helpRequestSchema } from "@/domain/schemas";
import { useCreateHelpRequest, useNearbyMasjids, useSession } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Chip, Stepper } from "@/components/ui/primitives";

const NEED_OPTIONS: Array<{ id: NeedCategory; label: string }> = [
  { id: "food_ration", label: "Food & ration" },
  { id: "medical", label: "Medical" },
  { id: "education_fees", label: "Education fees" },
  { id: "rent_utilities", label: "Rent or utilities" },
  { id: "marriage_assistance", label: "Marriage assistance" },
  { id: "other", label: "Other" },
];

export default function NeedHelpPage() {
  const router = useRouter();
  const { locality, lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const { data: masjids } = useNearbyMasjids(lat, lng, 30);
  const createHelp = useCreateHelpRequest();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const [step, setStep] = useState(1);
  const [needCategory, setNeedCategory] = useState<NeedCategory>("food_ration");
  const [householdSize, setHouseholdSize] = useState(4);
  const [description, setDescription] = useState("");
  const [selectedLoc, setSelectedLoc] = useState(locality.name);
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [masjidId, setMasjidId] = useState("");
  const [consent, setConsent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const effectiveMasjidId = masjidId || masjids?.[0]?.id || "";

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!session) {
      setAuthSheetOpen(true);
      return;
    }
    const parsed = helpRequestSchema.safeParse({
      needCategory,
      householdSize,
      description: description.trim() || undefined,
      locality: selectedLoc,
      contactPhone: phone,
      contactWhatsapp: whatsapp || undefined,
      assignedMasjidId: effectiveMasjidId,
      consent,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Please complete all required fields.");
      return;
    }
    await createHelp.mutateAsync({
      requesterId: session.userId,
      requesterFirstName: session.profile.displayName.split(" ")[0] ?? "Neighbour",
      createdById: session.userId,
      input: parsed.data,
    });
    setDone(true);
    pushToast("Your private request was received.", "success");
  };

  if (done) {
    return (
      <div className="min-h-dvh pb-16">
        <TopBar title="Request received" backHref="/charity" />
        <div className="p-5">
          <Card className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--green-tint)] text-[var(--green-dark)]">
              <IconCheck size={28} stroke={2.2} />
            </div>
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">
              Your request is safely submitted
            </h2>
            <p className="text-[14px] text-[var(--ink-2)]">
              Only the masjid committee you chose can view this. You can track status, add notes, or withdraw and delete your details anytime in Me → My help requests.
            </p>
            <Button fullWidth onClick={() => router.push("/me/help")}>
              View my help requests
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-24">
      <TopBar title="Request help (private)" backHref="/charity" />

      <div className="space-y-4 p-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--green)]/15 bg-[var(--green-tint)] p-3.5 text-[13px] text-[var(--green-dark)]">
          <IconLock size={18} stroke={1.9} className="mt-0.5 shrink-0" />
          <span>Your details are shared only with the masjid that verifies your request. They are never shown publicly.</span>
        </div>

        <Stepper currentStep={step} totalSteps={6} />

        {step === 1 ? (
          <Card className="space-y-3 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">What do you need?</h2>
            <div className="flex flex-wrap gap-2">
              {NEED_OPTIONS.map((opt) => (
                <Chip key={opt.id} selected={needCategory === opt.id} onClick={() => setNeedCategory(opt.id)}>
                  {opt.label}
                </Chip>
              ))}
            </div>
          </Card>
        ) : null}

        {step === 2 ? (
          <Card className="space-y-4 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">About your household</h2>
            <div>
              <label htmlFor="hh-size" className="mb-1 block text-[14px] font-medium text-[var(--ink)]">
                Number of people in household
              </label>
              <input
                id="hh-size"
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={householdSize}
                onChange={(e) => setHouseholdSize(Math.max(1, Number(e.target.value) || 1))}
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-[14px]">
                <label htmlFor="hh-desc" className="font-medium text-[var(--ink)]">
                  Short note (optional)
                </label>
                <span className="text-[12px] text-[var(--ink-2)]">{description.length}/300</span>
              </div>
              <textarea
                id="hh-desc"
                rows={4}
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Share whatever you feel comfortable sharing."
                className="w-full rounded-xl border border-[var(--border-strong)] p-3 text-[15px]"
              />
            </div>
          </Card>
        ) : null}

        {step === 3 ? (
          <Card className="space-y-3 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Where are you?</h2>
            <p className="text-[13px] text-[var(--ink-2)]">
              We never ask for your exact address up front — only your general area.
            </p>
            <select
              aria-label="Locality"
              value={selectedLoc}
              onChange={(e) => setSelectedLoc(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[15px]"
            >
              {APP_CONFIG.localities.map((l) => (
                <option key={l.id} value={l.name}>{l.name}</option>
              ))}
            </select>
          </Card>
        ) : null}

        {step === 4 ? (
          <Card className="space-y-3 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">How can we reach you?</h2>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number * (e.g. +91 98200 12345)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
            />
            <input
              type="tel"
              inputMode="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="WhatsApp (optional)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
            />
          </Card>
        ) : null}

        {step === 5 ? (
          <Card className="space-y-3 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Choose a masjid to verify</h2>
            <p className="text-[13px] text-[var(--ink-2)]">Nearest verified masjids are listed first.</p>
            <div className="space-y-2">
              {(masjids ?? []).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMasjidId(m.id)}
                  className={`w-full rounded-xl border p-3.5 text-start cursor-pointer ${effectiveMasjidId === m.id ? "border-[var(--indigo)] bg-[var(--powder)]/35" : "border-[var(--border)] bg-[var(--surface)]"}`}
                >
                  <div className="text-[15px] font-semibold text-[var(--ink)]">{m.name}</div>
                  <div className="text-[12px] text-[var(--ink-2)]">{m.locality} · {m.distanceKm.toFixed(1)} km</div>
                </button>
              ))}
            </div>
          </Card>
        ) : null}

        {step === 6 ? (
          <Card className="space-y-4 p-4">
            <h2 className="text-[18px] font-semibold text-[var(--ink)]">Privacy consent</h2>
            <label className="flex items-start gap-3 text-[14px] text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-5 w-5 rounded border-[var(--border-strong)] accent-[var(--indigo)]"
              />
              <span>
                I understand that my contact details will be visible only to the masjid committee I chose (and platform moderators if needed for safety). I can withdraw and delete this request at any time.
              </span>
            </label>
          </Card>
        ) : null}

        {errorMsg ? (
          <p role="alert" className="rounded-xl bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
            {errorMsg}
          </p>
        ) : null}

        <div className="flex gap-2">
          {step > 1 ? (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : null}
          {step < 6 ? (
            <Button fullWidth onClick={() => setStep(step + 1)}>
              Next
            </Button>
          ) : (
            <Button fullWidth onClick={handleSubmit} disabled={createHelp.isPending}>
              {createHelp.isPending ? "Submitting…" : "Submit privately"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
