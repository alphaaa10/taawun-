"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { repos } from "@/data";
import {
  useClaims,
  useCreateMasjid,
  useModerateBusiness,
  useModerateCampaign,
  useModerateClaim,
  useNearbyMasjids,
  useOpenReports,
  usePendingBusinesses,
  usePendingCampaigns,
  useResolveReport,
  useSession,
} from "@/hooks/use-queries";
import { APP_CONFIG } from "@/config/app";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import type { MasjidFacility, Profile } from "@/domain/types";
import { TopBar } from "@/components/ui/navigation";
import { Avatar, Button, Card, Chip, Skeleton, Switch } from "@/components/ui/primitives";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { AvatarUploader } from "@/components/shared/AvatarUploader";

export default function AdminQueuePage() {
  const qc = useQueryClient();
  const { lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const { data: pendingBiz, isLoading: bizLoading } = usePendingBusinesses();
  const { data: claims, isLoading: claimsLoading } = useClaims();
  const { data: reports, isLoading: repLoading } = useOpenReports();
  const { data: masjids, isLoading: masjidsLoading } = useNearbyMasjids(lat, lng, 100);

  const isSuperAdmin = session?.role === "super_admin";
  const isAdmin = session?.role === "admin" || isSuperAdmin;
  const allowed =
    session?.role === "moderator" ||
    isAdmin;

  const { data: pendingCampaigns, isLoading: campLoading } = usePendingCampaigns(allowed);

  const { data: users } = useQuery({
    queryKey: ["adminProfiles"],
    queryFn: () => repos.profile.listAllProfiles(),
    enabled: isSuperAdmin,
  });

  const modBiz = useModerateBusiness();
  const modCamp = useModerateCampaign();
  const modClaim = useModerateClaim();
  const resolveRep = useResolveReport();
  const createMasjid = useCreateMasjid();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<"businesses" | "campaigns" | "claims" | "reports" | "masjids" | "roles">("businesses");
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [showAddMasjid, setShowAddMasjid] = useState(false);
  const [mName, setMName] = useState("");
  const [mAddress, setMAddress] = useState("");
  const [mGoogleMapsUrl, setMGoogleMapsUrl] = useState("");
  const [mLocality, setMLocality] = useState(APP_CONFIG.localities[0]?.name ?? "Vasai West");
  const [mPhone, setMPhone] = useState("");
  const [mPhotoUrl, setMPhotoUrl] = useState("");
  const [mShowPhone, setMShowPhone] = useState(false);
  const [mVerified, setMVerified] = useState(true);
  const [mFacilities, setMFacilities] = useState<MasjidFacility[]>(["wudu_area"]);
  const [mLat, setMLat] = useState<number>(lat);
  const [mLng, setMLng] = useState<number>(lng);
  const [mGpsSaved, setMGpsSaved] = useState(false);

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
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5" role="tablist" aria-label="Admin sections">
          {[
            { id: "businesses" as const, label: `Listings (${pendingBiz?.length ?? 0})` },
            { id: "campaigns" as const, label: `Campaigns (${pendingCampaigns?.length ?? 0})` },
            { id: "claims" as const, label: `Claims (${(claims ?? []).filter((c) => c.status === "pending").length})` },
            { id: "reports" as const, label: `Reports (${reports?.length ?? 0})` },
            { id: "masjids" as const, label: `Masjids (${masjids?.length ?? 0})` },
            ...(isSuperAdmin ? [{ id: "roles" as const, label: "Roles" }] : []),
          ].map((t) => (
            <Chip key={t.id} selected={tab === t.id} onClick={() => setTab(t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>

        {tab === "businesses" ? (
          bizLoading ? (
            <Skeleton className="h-32 rounded-2xl" />
          ) : (pendingBiz?.length ?? 0) === 0 ? (
            <EmptyState title="No pending business listings." />
          ) : (
            <div className="space-y-3">
              {pendingBiz!.map((b) => (
                <Card key={b.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-[var(--ink)]">{b.name}</h2>
                      <p className="text-[13px] text-[var(--ink-2)]">{b.locality} · {b.phone}</p>
                    </div>
                    <Badge variant="neutral">Pending</Badge>
                  </div>

                  {b.photos && b.photos.length > 0 ? (
                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {b.photos.map((p) => (
                        <div key={p.id} className="aspect-[4/3] w-36 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--page)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.url} alt={p.alt || b.name} className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <p className="text-[13px] text-[var(--ink-2)]">{b.description}</p>

                  <div className="rounded-xl bg-[var(--page)] p-3 text-[12px] space-y-1 text-[var(--ink-2)]">
                    <div><strong className="text-[var(--ink)]">Address:</strong> {b.addressText}{b.landmark ? ` (${b.landmark})` : ""}</div>
                    {b.whatsapp ? <div><strong className="text-[var(--ink)]">WhatsApp:</strong> {b.whatsapp}</div> : null}
                    {b.email ? <div><strong className="text-[var(--ink)]">Email:</strong> {b.email}</div> : null}
                    <div><strong className="text-[var(--ink)]">Tags:</strong> {b.tags.join(", ") || "None"} · <strong className="text-[var(--ink)]">Languages:</strong> {b.languages.join(", ")}</div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/business/${b.id}`}
                      className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--page)]"
                    >
                      View full listing ↗
                    </Link>
                    {b.googleMapsUrl ? (
                      <a
                        href={b.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--indigo)] hover:bg-[var(--page)]"
                      >
                        Open Google Profile ↗
                      </a>
                    ) : null}
                  </div>

                  <input
                    type="text"
                    value={rejectReasons[b.id] ?? ""}
                    onChange={(e) => setRejectReasons((prev) => ({ ...prev, [b.id]: e.target.value }))}
                    placeholder="Optional note if rejecting (e.g. unclear photo)"
                    className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px]"
                  />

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
                          {
                            id: b.id,
                            decision: "rejected",
                            reason:
                              (rejectReasons[b.id] ?? "").trim() ||
                              "Please add clearer details and resubmit.",
                          },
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

        {tab === "campaigns" ? (
          campLoading ? (
            <Skeleton className="h-32 rounded-2xl" />
          ) : (pendingCampaigns?.length ?? 0) === 0 ? (
            <EmptyState title="No pending campaigns." />
          ) : (
            <div className="space-y-3">
              {pendingCampaigns!.map((c) => (
                <Card key={c.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-[var(--ink)]">{c.title}</h2>
                      <p className="text-[13px] text-[var(--ink-2)]">
                        {c.charityCategory.replace("_", " ")} · {c.locality} · {c.masjidName}
                      </p>
                    </div>
                    <Badge variant={c.urgency === "urgent" ? "urgent" : "neutral"}>
                      {c.urgency === "urgent" ? "Urgent" : "Pending"}
                    </Badge>
                  </div>

                  <p className="text-[13px] text-[var(--ink-2)]">{c.description}</p>

                  <div className="rounded-xl bg-[var(--page)] p-3 text-[12px] space-y-1 text-[var(--ink-2)]">
                    {c.goalAmount ? (
                      <div><strong className="text-[var(--ink)]">Goal:</strong> ₹{c.goalAmount.toLocaleString("en-IN")}</div>
                    ) : null}
                    {c.donationInfoOverride?.upiId ? (
                      <div><strong className="text-[var(--ink)]">UPI:</strong> {c.donationInfoOverride.upiId}</div>
                    ) : null}
                    {c.donationInfoOverride?.upiQrUrl ? (
                      <div className="pt-1">
                        <div className="mb-1 font-semibold text-[var(--ink)]">UPI QR code:</div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.donationInfoOverride.upiQrUrl}
                          alt="Uploaded UPI QR"
                          className="h-32 w-32 rounded-xl border border-[var(--border)] bg-white object-contain p-1"
                        />
                      </div>
                    ) : null}
                    {c.donationInfoOverride?.cashContactPhone ? (
                      <div>
                        <strong className="text-[var(--ink)]">Contact:</strong>{" "}
                        {c.donationInfoOverride.cashContactName ? `${c.donationInfoOverride.cashContactName} · ` : ""}
                        {c.donationInfoOverride.cashContactPhone}
                      </div>
                    ) : null}
                    {c.donationInfoOverride?.cashNote ? (
                      <div><strong className="text-[var(--ink)]">Note:</strong> {c.donationInfoOverride.cashNote}</div>
                    ) : null}
                  </div>

                  {isAdmin ? (
                    <>
                      <input
                        value={rejectReasons[c.id] ?? ""}
                        onChange={(e) =>
                          setRejectReasons((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder="Rejection reason (optional)"
                        className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px]"
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          fullWidth
                          disabled={modCamp.isPending}
                          onClick={() =>
                            modCamp.mutate(
                              { id: c.id, decision: "live" },
                              { onSuccess: () => pushToast("Campaign approved and live!", "success") },
                            )
                          }
                        >
                          Approve (Go live)
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          fullWidth
                          disabled={modCamp.isPending}
                          onClick={() =>
                            modCamp.mutate(
                              {
                                id: c.id,
                                decision: "rejected",
                                reason:
                                  (rejectReasons[c.id] ?? "").trim() ||
                                  "Please add clearer verification details and resubmit.",
                              },
                              { onSuccess: () => pushToast("Campaign rejected", "info") },
                            )
                          }
                        >
                          Reject
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-[12px] text-[var(--ink-2)]">
                      Only admins or super admins can approve or reject campaigns.
                    </p>
                  )}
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

        {tab === "masjids" ? (
          <div className="space-y-3">
            {isAdmin ? (
              showAddMasjid ? (
                <Card className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-semibold text-[var(--ink)]">Add a masjid</h2>
                    <Button size="sm" variant="ghost" onClick={() => setShowAddMasjid(false)}>
                      Cancel
                    </Button>
                  </div>
                  <AvatarUploader
                    name={mName || "M"}
                    value={mPhotoUrl}
                    onChange={setMPhotoUrl}
                    label="Masjid logo (optional)"
                    hint="Square logo or photo of the masjid"
                    shape="rounded"
                    tint="mint"
                  />
                  <input
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    placeholder="Masjid name *"
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px]"
                  />
                  <input
                    value={mAddress}
                    onChange={(e) => setMAddress(e.target.value)}
                    placeholder="Full address *"
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px]"
                  />
                  <input
                    type="url"
                    value={mGoogleMapsUrl}
                    onChange={(e) => setMGoogleMapsUrl(e.target.value)}
                    placeholder="Google Maps link (optional)"
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px]"
                  />
                  <select
                    value={mLocality}
                    onChange={(e) => {
                      const locName = e.target.value;
                      setMLocality(locName);
                      const found = APP_CONFIG.localities.find((l) => l.name === locName);
                      if (found && !mGpsSaved) {
                        setMLat(found.lat);
                        setMLng(found.lng);
                      }
                    }}
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
                  >
                    {APP_CONFIG.localities.map((l) => (
                      <option key={l.id} value={l.name}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant={mGpsSaved ? "subtle" : "secondary"}
                    fullWidth
                    onClick={() => {
                      if (typeof navigator === "undefined" || !navigator.geolocation) {
                        pushToast("GPS unavailable — using selected locality", "info");
                        return;
                      }
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          setMLat(pos.coords.latitude);
                          setMLng(pos.coords.longitude);
                          setMGpsSaved(true);
                          pushToast("Exact masjid GPS saved", "success");
                        },
                        () => pushToast("Could not read GPS — using selected locality", "info"),
                        { enableHighAccuracy: true, timeout: 8000 },
                      );
                    }}
                  >
                    {mGpsSaved ? "Exact GPS saved" : "Use my current GPS location (optional)"}
                  </Button>
                  <input
                    type="tel"
                    value={mPhone}
                    onChange={(e) => setMPhone(e.target.value)}
                    placeholder="Committee phone (optional)"
                    className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px]"
                  />
                  <div>
                    <p className="mb-1.5 text-[12px] font-medium text-[var(--ink-2)]">Facilities</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: "wudu_area", label: "Wudu" },
                          { id: "womens_section", label: "Ladies" },
                          { id: "parking", label: "Parking" },
                          { id: "wheelchair_access", label: "Wheelchair" },
                          { id: "ac", label: "AC" },
                          { id: "madrasa", label: "Madrasa" },
                        ] as Array<{ id: MasjidFacility; label: string }>
                      ).map((f) => {
                        const active = mFacilities.includes(f.id);
                        return (
                          <Chip
                            key={f.id}
                            selected={active}
                            onClick={() =>
                              setMFacilities((prev) =>
                                active ? prev.filter((x) => x !== f.id) : [...prev, f.id],
                              )
                            }
                          >
                            {f.label}
                          </Chip>
                        );
                      })}
                    </div>
                  </div>
                  <Switch
                    label="Show committee phone publicly"
                    checked={mShowPhone}
                    onChange={setMShowPhone}
                  />
                  <Switch label="Mark as verified masjid" checked={mVerified} onChange={setMVerified} />
                  <Button
                    fullWidth
                    disabled={createMasjid.isPending}
                    onClick={async () => {
                      if (mName.trim().length < 3 || mAddress.trim().length < 5) {
                        pushToast("Enter masjid name and address", "danger");
                        return;
                      }
                      try {
                        await createMasjid.mutateAsync({
                          name: mName.trim(),
                          addressText: mAddress.trim(),
                          googleMapsUrl: mGoogleMapsUrl.trim() || undefined,
                          locality: mLocality,
                          city: APP_CONFIG.defaultCity,
                          lat: mLat,
                          lng: mLng,
                          facilities: mFacilities,
                          phone: mPhone.trim() || undefined,
                          photoUrl: mPhotoUrl || undefined,
                          showCommitteeContact: mShowPhone,
                          verified: mVerified,
                        });
                        setMName("");
                        setMAddress("");
                        setMGoogleMapsUrl("");
                        setMPhone("");
                        setMPhotoUrl("");
                        setMGpsSaved(false);
                        setShowAddMasjid(false);
                        pushToast("Masjid added!", "success");
                      } catch (err) {
                        pushToast(err instanceof Error ? err.message : "Could not add masjid", "danger");
                      }
                    }}
                  >
                    {createMasjid.isPending ? "Saving…" : "Save masjid"}
                  </Button>
                </Card>
              ) : (
                <Button fullWidth onClick={() => setShowAddMasjid(true)}>
                  + Add masjid
                </Button>
              )
            ) : null}

            {masjidsLoading ? (
              <Skeleton className="h-32 rounded-2xl" />
            ) : (masjids?.length ?? 0) === 0 ? (
              <EmptyState title="No masjids found yet." />
            ) : (
              <div className="space-y-3">
                <p className="text-[13px] text-[var(--ink-2)]">
                  Select any masjid to update jamaat times, post announcements/janaza notices, confirm donations, or review private help requests.
                </p>
                {masjids!.map((m) => (
                  <Card key={m.id} className="flex items-center justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={m.name} src={m.photoUrl} tint="mint" size="sm" className="!rounded-xl" />
                      <div className="min-w-0">
                        <h2 className="truncate text-[15px] font-semibold text-[var(--ink)]">
                          {m.name}
                        </h2>
                        <p className="truncate text-[12px] text-[var(--ink-2)]">
                          {m.locality} · {m.city}
                        </p>
                      </div>
                    </div>
                    <Link href={`/masjid/${m.id}/manage`} className="shrink-0">
                      <Button size="sm">Manage</Button>
                    </Link>
                  </Card>
                ))}
              </div>
            )}
          </div>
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
