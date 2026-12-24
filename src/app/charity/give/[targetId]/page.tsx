"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { IconCheck, IconCopy, IconExternalLink } from "@tabler/icons-react";
import { useCampaign, useCreatePledge, useMasjid, useSession } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { buildUpiUrl } from "@/lib/format";
import type { PledgeMode } from "@/domain/types";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, SegmentedControl, Skeleton, Switch } from "@/components/ui/primitives";
import { CallButton, ErrorState, VerifiedBadge, WhatsAppButton } from "@/components/ui/feedback";

export default function GiveFlowPage() {
  const params = useParams<{ targetId: string }>();
  const { data: session } = useSession();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);
  const createPledge = useCreatePledge();

  const isMasjidDirect = params.targetId.startsWith("masjid-");
  const { data: campaign, isLoading: campLoading } = useCampaign(isMasjidDirect ? "" : params.targetId);
  const masjidId = isMasjidDirect ? params.targetId : (campaign?.masjidId ?? "");
  const { data: masjid, isLoading: masjidLoading } = useMasjid(masjidId);

  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PledgeMode>("upi");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const loading = campLoading || masjidLoading;

  if (loading) {
    return (
      <div>
        <TopBar title="Give directly" backHref="/charity" />
        <div className="space-y-4 p-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!masjid) {
    return (
      <div>
        <TopBar title="Give directly" backHref="/charity" />
        <div className="p-4"><ErrorState message="Payment details could not be loaded." /></div>
      </div>
    );
  }

  const info = campaign?.donationInfoOverride ?? masjid.donationInfo;
  const title = campaign?.title ?? `${masjid.name} — General Sadqa Fund`;
  const upiUrl = info.upiId
    ? buildUpiUrl({
        pa: info.upiId,
        pn: info.upiName ?? masjid.name,
        am: Number(amount) > 0 ? Number(amount) : undefined,
        tn: campaign ? campaign.title.slice(0, 30) : "Sadqa",
      })
    : "";

  const copyField = async (label: string, val?: string) => {
    if (!val) return;
    await navigator.clipboard?.writeText(val);
    pushToast(`${label} copied`, "success");
  };

  const handleReportDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      setAuthSheetOpen(true);
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      pushToast("Enter an amount greater than 0", "danger");
      return;
    }
    await createPledge.mutateAsync({
      campaignId: campaign?.id,
      masjidId: masjid.id,
      donorId: session.userId,
      donorName: session.profile.displayName,
      input: {
        amount: amt,
        mode,
        isAnonymous,
        note: note.trim() || undefined,
      },
    });
    setSubmitted(true);
    pushToast("Thank you. Sent to the masjid to confirm.", "success");
  };

  if (submitted) {
    return (
      <div className="min-h-dvh pb-16">
        <TopBar title="JazakAllah khair" backHref="/charity" />
        <div className="p-5">
          <Card className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--green-tint)] text-[var(--green-dark)]">
              <IconCheck size={28} stroke={2.2} />
            </div>
            <h2 className="text-[22px] font-semibold text-[var(--ink)]">
              JazakAllah khair for your generosity
            </h2>
            <p className="text-[14px] text-[var(--ink-2)]">
              Your reported contribution has been shared with <strong>{masjid.name}</strong>. It will be added to the public total once the organizer confirms receipt.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Link href={campaign ? `/charity/campaigns/${campaign.id}` : `/masjid/${masjid.id}`}>
                <Button fullWidth>Back to {campaign ? "campaign" : "masjid"}</Button>
              </Link>
              <Link href="/charity">
                <Button fullWidth variant="secondary">Explore more campaigns</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-20">
      <TopBar title="Give directly" backHref={campaign ? `/charity/campaigns/${campaign.id}` : `/masjid/${masjid.id}`} />

      <div className="space-y-4 p-4">
        {/* Header card */}
        <Card className="space-y-2 bg-[var(--blush)]/60 p-4">
          <VerifiedBadge kind="masjid" verifiedAt={masjid.verifiedAt} label="Verified masjid" />
          <h2 className="text-[18px] font-semibold text-[var(--ink)]">{title}</h2>
          <p className="text-[13px] text-[var(--blush-ink)]">{masjid.name}</p>
        </Card>

        {/* Disclaimer */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--cream)] p-3.5 text-[12px] leading-relaxed text-[var(--cream-ink)]">
          <strong>Important:</strong> Taawun only shares payment details. We never receive, hold, or move money. Please verify details directly with the masjid before donating.
        </div>

        {/* Payment method switcher */}
        <SegmentedControl<PledgeMode>
          options={[
            { value: "upi", label: "UPI" },
            { value: "bank", label: "Bank" },
            { value: "cash", label: "Cash" },
          ]}
          value={mode}
          onChange={setMode}
        />

        {mode === "upi" ? (
          <Card className="space-y-4 p-5 text-center">
            {info.upiQrUrl || info.upiId ? (
              <>
                <div className="mx-auto inline-flex rounded-2xl border border-[var(--border)] bg-white p-4">
                  {info.upiQrUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={info.upiQrUrl}
                      alt={info.upiName ? `UPI QR for ${info.upiName}` : "UPI QR code"}
                      className="h-44 w-44 rounded-lg object-contain"
                    />
                  ) : (
                    <QRCodeSVG value={upiUrl} size={168} fgColor="#1E2A4A" />
                  )}
                </div>
                {info.upiId ? (
                  <div>
                    <p className="text-[12px] text-[var(--ink-2)]">UPI ID</p>
                    <p className="mt-0.5 font-mono text-[15px] font-semibold text-[var(--ink)]">
                      {info.upiId}
                    </p>
                  </div>
                ) : null}
                {info.upiId ? (
                  <div className="flex gap-2">
                    <Button variant="secondary" fullWidth onClick={() => copyField("UPI ID", info.upiId)}>
                      <IconCopy size={17} stroke={1.8} />
                      Copy UPI ID
                    </Button>
                    <a
                      href={upiUrl}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--indigo)] px-4 text-[14px] font-medium text-white hover:bg-[var(--indigo-hover)]"
                    >
                      <IconExternalLink size={17} stroke={1.8} />
                      Open UPI app
                    </a>
                  </div>
                ) : (
                  <p className="text-[13px] text-[var(--ink-2)]">
                    Scan this QR code with any UPI app (GPay, PhonePe, Paytm).
                  </p>
                )}
              </>
            ) : (
              <p className="text-[14px] text-[var(--ink-2)]">UPI is not listed by this masjid. Try Bank or Cash.</p>
            )}
          </Card>
        ) : null}

        {mode === "bank" ? (
          <Card className="divide-y divide-[var(--border)] overflow-hidden">
            {info.bankAccountNumber ? (
              [
                { label: "Account name", value: info.bankAccountName },
                { label: "Bank name", value: info.bankName },
                { label: "Account number", value: info.bankAccountNumber },
                { label: "IFSC code", value: info.bankIfsc },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0">
                    <div className="text-[12px] text-[var(--ink-2)]">{row.label}</div>
                    <div className="truncate font-mono text-[14px] font-medium text-[var(--ink)]">
                      {row.value ?? "—"}
                    </div>
                  </div>
                  {row.value ? (
                    <Button size="sm" variant="secondary" onClick={() => copyField(row.label, row.value)}>
                      Copy
                    </Button>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="p-4 text-[14px] text-[var(--ink-2)]">
                Bank details are not listed by this masjid. Please use UPI or contact the office.
              </div>
            )}
          </Card>
        ) : null}

        {mode === "cash" ? (
          <Card className="space-y-3 p-4">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">
              {info.cashContactName ?? "Masjid office desk"}
            </h3>
            <p className="text-[14px] text-[var(--ink-2)]">
              {info.cashNote ?? "Contact the masjid committee to hand over cash and receive a printed receipt."}
            </p>
            {info.cashContactPhone ? (
              <div className="flex gap-2">
                <CallButton phone={info.cashContactPhone} variant="primary" className="flex-1" />
                {info.cashContactWhatsapp ? (
                  <WhatsAppButton phone={info.cashContactWhatsapp} className="flex-1" />
                ) : null}
              </div>
            ) : null}
          </Card>
        ) : null}

        {/* Optional report pledge form */}
        <Card className="space-y-3 p-4">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">
            I’ve sent my donation <span className="text-[13px] font-normal text-[var(--ink-2)]">(optional)</span>
          </h3>
          <p className="text-[13px] text-[var(--ink-2)]">
            Record it here so the masjid can confirm receipt. It stays private until confirmed.
          </p>
          <form onSubmit={handleReportDonation} className="space-y-3">
            <div>
              <label htmlFor="pledge-amt" className="mb-1 block text-[13px] font-medium text-[var(--ink)]">
                Amount sent (INR)
              </label>
              <input
                id="pledge-amt"
                type="number"
                inputMode="numeric"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 1000"
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px]"
              />
            </div>
            <Switch
              label="Give anonymously"
              description="Hide your name from organizer records"
              checked={isAnonymous}
              onChange={setIsAnonymous}
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={240}
              placeholder="Optional note (e.g. for ration packs)"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px]"
            />
            <Button type="submit" fullWidth disabled={createPledge.isPending}>
              {createPledge.isPending ? "Recording…" : "Report my donation"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
