"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { repos } from "@/data";
import {
  useCreateCampaign,
  useMasjid,
  useMasjidHelpRequests,
  useMasjidPledges,
  useSession,
  useUpdateHelpStatus,
  useUpdatePledgeStatus,
} from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { formatInr, formatRelativeDays } from "@/lib/format";
import { formatTime12h } from "@/lib/hours";
import type { AnnouncementType, HelpRequestStatus, JamaatPrayerKey } from "@/domain/types";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, SegmentedControl, Skeleton } from "@/components/ui/primitives";
import { Badge, CallButton, ErrorState, WhatsAppButton } from "@/components/ui/feedback";
import { AvatarUploader } from "@/components/shared/AvatarUploader";

const DEFAULT_PRAYERS: Array<{ prayer: JamaatPrayerKey; defaultTime: string }> = [
  { prayer: "fajr", defaultTime: "05:30" },
  { prayer: "dhuhr", defaultTime: "13:30" },
  { prayer: "asr", defaultTime: "17:00" },
  { prayer: "maghrib", defaultTime: "18:30" },
  { prayer: "isha", defaultTime: "20:15" },
  { prayer: "jumuah", defaultTime: "13:45" },
];

export default function MasjidManagePage() {
  const params = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: session } = useSession();
  const { data: masjid, isLoading } = useMasjid(params.id);
  const { data: pledges } = useMasjidPledges(params.id);
  const { data: helpReqs } = useMasjidHelpRequests(params.id);
  const updatePledge = useUpdatePledgeStatus();
  const updateHelp = useUpdateHelpStatus();
  const createCampaign = useCreateCampaign();
  const pushToast = useUiStore((s) => s.pushToast);

  const [tab, setTab] = useState<"jamaat" | "notices" | "pledges" | "help">("jamaat");
  const [effDate, setEffDate] = useState(new Date().toISOString().slice(0, 10));
  const [times, setTimes] = useState<Record<string, string>>({});
  const [noticeType, setNoticeType] = useState<AnnouncementType>("general");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [campTitle, setCampTitle] = useState("");
  const [campGoal, setCampGoal] = useState("");
  const [mapsUrl, setMapsUrl] = useState<string | null>(null);
  const [savingLogo, setSavingLogo] = useState(false);
  const [savingMaps, setSavingMaps] = useState(false);

  if (isLoading) {
    return (
      <div>
        <TopBar title="Manage masjid" backHref={`/masjid/${params.id}`} />
        <div className="p-4"><Skeleton className="h-48 rounded-2xl" /></div>
      </div>
    );
  }

  if (!masjid) {
    return (
      <div>
        <TopBar title="Manage masjid" backHref="/masjid" />
        <div className="p-4"><ErrorState message="Masjid not found." /></div>
      </div>
    );
  }

  const handleSaveJamaat = async () => {
    const sourceRows =
      masjid.jamaatTimes.length > 0
        ? masjid.jamaatTimes.map((e) => ({
            prayer: e.prayer as JamaatPrayerKey,
            time: times[e.prayer] ?? e.time,
            khutbahTime: e.khutbahTime,
          }))
        : DEFAULT_PRAYERS.map((d) => ({
            prayer: d.prayer,
            time: times[d.prayer] ?? d.defaultTime,
            khutbahTime: undefined,
          }));

    const entries = sourceRows.map((e) => ({
      masjidId: masjid.id,
      prayer: e.prayer,
      time: e.time,
      khutbahTime: e.khutbahTime,
      effectiveFrom: effDate,
      updatedBy: session?.userId ?? "admin",
    }));
    await repos.masjid.updateJamaatTimes(masjid.id, entries);
    qc.invalidateQueries({ queryKey: ["masjid", masjid.id] });
    pushToast("Jamaat timings updated", "success");
  };

  const handlePostNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    await repos.announcement.createAnnouncement({
      masjidId: masjid.id,
      masjidName: masjid.name,
      authorId: session?.userId ?? "admin",
      type: noticeType,
      title: noticeTitle.trim(),
      body: noticeBody.trim(),
      locality: masjid.locality,
      lat: masjid.lat,
      lng: masjid.lng,
      expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    });
    qc.invalidateQueries({ queryKey: ["announcements"] });
    qc.invalidateQueries({ queryKey: ["urgentAnnouncements"] });
    setNoticeTitle("");
    setNoticeBody("");
    pushToast("Announcement posted", "success");
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campTitle.trim()) return;
    await createCampaign.mutateAsync({
      masjidId: masjid.id,
      masjidName: masjid.name,
      masjidVerified: masjid.verified,
      organizerId: session?.userId ?? "admin",
      type: "general",
      charityCategory: "money",
      title: campTitle.trim(),
      description: `Organized by ${masjid.name} for verified local needs.`,
      locality: masjid.locality,
      goalAmount: Number(campGoal) > 0 ? Number(campGoal) : undefined,
      urgency: "normal",
      status: "live",
    });
    setCampTitle("");
    setCampGoal("");
    pushToast("Campaign created", "success");
  };

  return (
    <div className="pb-24">
      <TopBar title="Manage masjid" subtitle={masjid.name} backHref={`/masjid/${masjid.id}`} />

      <div className="space-y-4 p-4">
        <Card className="space-y-3 p-4">
          <AvatarUploader
            name={masjid.name}
            value={masjid.photoUrl}
            label="Masjid logo"
            hint="Shown on masjid cards and header"
            shape="rounded"
            tint="mint"
            disabled={savingLogo}
            onChange={async (nextUrl) => {
              setSavingLogo(true);
              try {
                await repos.masjid.updateMasjid(masjid.id, { photoUrl: nextUrl });
                qc.invalidateQueries({ queryKey: ["masjid", masjid.id] });
                qc.invalidateQueries({ queryKey: ["masjids"] });
                pushToast(nextUrl ? "Masjid logo updated" : "Masjid logo removed", "success");
              } catch {
                pushToast("Could not update masjid logo", "danger");
              } finally {
                setSavingLogo(false);
              }
            }}
          />
          <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
            <label className="block text-[13px] font-medium text-[var(--ink)]">
              Google Maps link (optional)
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={mapsUrl ?? masjid.googleMapsUrl ?? ""}
                onChange={(e) => setMapsUrl(e.target.value)}
                placeholder="https://maps.app.goo.gl/..."
                className="min-h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px]"
              />
              <Button
                size="sm"
                variant="secondary"
                disabled={savingMaps}
                onClick={async () => {
                  setSavingMaps(true);
                  try {
                    await repos.masjid.updateMasjid(masjid.id, {
                      googleMapsUrl: (mapsUrl ?? masjid.googleMapsUrl ?? "").trim(),
                    });
                    qc.invalidateQueries({ queryKey: ["masjid", masjid.id] });
                    pushToast("Google Maps link saved", "success");
                  } catch {
                    pushToast("Could not save Google Maps link", "danger");
                  } finally {
                    setSavingMaps(false);
                  }
                }}
              >
                {savingMaps ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </Card>

        <SegmentedControl<"jamaat" | "notices" | "pledges" | "help">
          options={[
            { value: "jamaat", label: "Jamaat" },
            { value: "notices", label: "Post" },
            { value: "pledges", label: "Donations" },
            { value: "help", label: "Help" },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "jamaat" ? (
          <Card className="space-y-3 p-4">
            <label className="block text-[13px] font-medium text-[var(--ink)]">
              Effective from date
              <input
                type="date"
                value={effDate}
                onChange={(e) => setEffDate(e.target.value)}
                className="mt-1 min-h-10 w-full rounded-xl border border-[var(--border-strong)] px-3 text-[14px]"
              />
            </label>
            {(masjid.jamaatTimes.length > 0
              ? masjid.jamaatTimes.map((e) => ({ id: e.id, prayer: e.prayer, time: e.time }))
              : DEFAULT_PRAYERS.map((d) => ({ id: d.prayer, prayer: d.prayer, time: d.defaultTime }))
            ).map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3">
                <span className="text-[14px] font-medium capitalize text-[var(--ink)]">
                  {entry.prayer}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-medium tabular-nums text-[var(--ink-2)]">
                    {formatTime12h(times[entry.prayer] ?? entry.time)}
                  </span>
                  <input
                    type="time"
                    value={times[entry.prayer] ?? entry.time}
                    onChange={(e) => setTimes((prev) => ({ ...prev, [entry.prayer]: e.target.value }))}
                    className="min-h-10 rounded-xl border border-[var(--border-strong)] px-3 text-[14px]"
                  />
                </div>
              </div>
            ))}
            <Button fullWidth onClick={handleSaveJamaat}>Save jamaat times</Button>
          </Card>
        ) : null}

        {tab === "notices" ? (
          <div className="space-y-4">
            <Card className="space-y-3 p-4">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">Post announcement</h2>
              <form onSubmit={handlePostNotice} className="space-y-3">
                <select
                  value={noticeType}
                  onChange={(e) => setNoticeType(e.target.value as AnnouncementType)}
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
                >
                  <option value="general">General</option>
                  <option value="event">Event / Lecture</option>
                  <option value="urgent">Urgent</option>
                  <option value="janaza">Janaza notice</option>
                </select>
                <input
                  value={noticeTitle}
                  onChange={(e) => setNoticeTitle(e.target.value)}
                  placeholder="Title"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3 text-[14px]"
                />
                <textarea
                  rows={3}
                  value={noticeBody}
                  onChange={(e) => setNoticeBody(e.target.value)}
                  placeholder="Calm, concise message"
                  className="w-full rounded-xl border border-[var(--border-strong)] p-3 text-[14px]"
                />
                <Button type="submit" fullWidth>Publish notice</Button>
              </form>
            </Card>

            <Card className="space-y-3 p-4">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">Create quick campaign</h2>
              <form onSubmit={handleCreateCampaign} className="space-y-3">
                <input
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="Campaign title"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3 text-[14px]"
                />
                <input
                  type="number"
                  value={campGoal}
                  onChange={(e) => setCampGoal(e.target.value)}
                  placeholder="Optional goal (INR)"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3 text-[14px]"
                />
                <Button type="submit" variant="secondary" fullWidth>Create campaign</Button>
              </form>
            </Card>
          </div>
        ) : null}

        {tab === "pledges" ? (
          <div className="space-y-3">
            {(pledges?.length ?? 0) === 0 ? (
              <Card className="p-4 text-[14px] text-[var(--ink-2)]">No reported donations yet.</Card>
            ) : (
              pledges!.map((p) => (
                <Card key={p.id} className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink)]">{formatInr(p.amount)}</span>
                    <Badge variant={p.status === "confirmed" ? "open" : p.status === "not_received" ? "urgent" : "neutral"}>
                      {p.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="text-[13px] text-[var(--ink-2)]">
                    {p.donorName} · {p.mode.toUpperCase()} {p.campaignTitle ? `· ${p.campaignTitle}` : ""}
                  </p>
                  {p.status === "reported" ? (
                    <div className="flex gap-2 pt-1">
                      <Button
                        size="sm"
                        fullWidth
                        onClick={() =>
                          updatePledge.mutate(
                            { pledgeId: p.id, status: "confirmed", confirmedBy: session?.userId ?? "admin" },
                            { onSuccess: () => pushToast("Confirmed & added to campaign total", "success") },
                          )
                        }
                      >
                        Confirm received
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        fullWidth
                        onClick={() =>
                          updatePledge.mutate(
                            { pledgeId: p.id, status: "not_received", confirmedBy: session?.userId ?? "admin" },
                            { onSuccess: () => pushToast("Marked as not received", "info") },
                          )
                        }
                      >
                        Not received
                      </Button>
                    </div>
                  ) : null}
                </Card>
              ))
            )}
          </div>
        ) : null}

        {tab === "help" ? (
          <div className="space-y-3">
            {(helpReqs?.length ?? 0) === 0 ? (
              <Card className="p-4 text-[14px] text-[var(--ink-2)]">No help requests assigned to this masjid.</Card>
            ) : (
              helpReqs!.map((r) => (
                <Card key={r.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-semibold capitalize text-[var(--ink)]">
                        {r.needCategory.replace("_", " ")} · {r.locality}
                      </span>
                      <p className="text-[12px] text-[var(--ink-2)]">
                        {r.requesterFirstName || "Community member"} · Household of {r.householdSize} · {formatRelativeDays(r.createdAt)}
                      </p>
                    </div>
                    <Badge variant={r.status === "verified" || r.status === "fulfilled" ? "open" : "neutral"}>
                      {r.status.replace("_", " ")}
                    </Badge>
                  </div>

                  {r.description ? (
                    <div className="rounded-xl bg-[var(--page)] p-3 text-[13px] leading-relaxed text-[var(--ink)] whitespace-pre-wrap">
                      {r.description}
                    </div>
                  ) : (
                    <p className="text-[12px] italic text-[var(--ink-2)]">No extra details provided.</p>
                  )}

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[12px] text-[var(--ink-2)]">
                    <strong className="text-[var(--ink)]">Phone:</strong> {r.contactPhone}
                    {r.contactWhatsapp && r.contactWhatsapp !== r.contactPhone ? (
                      <>
                        {" · "}
                        <strong className="text-[var(--ink)]">WhatsApp:</strong> {r.contactWhatsapp}
                      </>
                    ) : null}
                  </div>

                  <div className="flex gap-2">
                    <CallButton phone={r.contactPhone} variant="secondary" className="flex-1" />
                    <WhatsAppButton
                      phone={r.contactWhatsapp || r.contactPhone}
                      message={`Assalamu alaikum, reaching out privately regarding your help request on Taawun.`}
                      className="flex-1"
                    />
                  </div>

                  <label className="block space-y-1 text-[12px] font-medium text-[var(--ink-2)]">
                    Update status
                    <select
                      aria-label="Update status"
                      value={r.status}
                      onChange={(e) =>
                        updateHelp.mutate(
                          { id: r.id, status: e.target.value as HelpRequestStatus, verifiedBy: session?.userId },
                          { onSuccess: () => pushToast("Status updated", "success") },
                        )
                      }
                      className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] text-[var(--ink)]"
                    >
                      {["submitted", "under_verification", "verified", "being_helped", "fulfilled", "closed"].map((st) => (
                        <option key={st} value={st}>{st.replace("_", " ")}</option>
                      ))}
                    </select>
                  </label>
                </Card>
              ))
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
