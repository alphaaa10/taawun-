"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { IconBell, IconBuildingMosque, IconCompass } from "@tabler/icons-react";
import { useMasjid, useNearbyMasjids } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { formatClockTime, getNextPrayerState, PRAYER_LABELS } from "@/lib/prayer";
import { formatTime12h } from "@/lib/hours";
import { formatDistanceKm } from "@/lib/geo";
import type { JamaatPrayerKey, MasjidFacility, PrayerKey } from "@/domain/types";
import { PrayerHeroCard } from "@/components/shared/PrayerHeroCard";
import { SafeMapView } from "@/components/shared/LeafletMap";
import { Card, SegmentedControl, Skeleton } from "@/components/ui/primitives";
import { Badge, ErrorState, VerifiedBadge } from "@/components/ui/feedback";

const FACILITY_SHORT: Record<MasjidFacility, string> = {
  womens_section: "Women",
  wudu_area: "Wudu",
  parking: "Parking",
  wheelchair_access: "Accessible",
  ac: "AC",
  madrasa: "Madrasa",
};

export default function MasjidHubPage() {
  const { lat, lng } = useActiveLocation();
  const primaryMasjidId = useUiStore((s) => s.primaryMasjidId);
  const prayerMethod = useUiStore((s) => s.prayerMethod);
  const asrSchool = useUiStore((s) => s.asrSchool);
  const prayerAdjustments = useUiStore((s) => s.prayerAdjustments);

  const [timeMode, setTimeMode] = useState<"calculated" | "jamaat">("calculated");
  const [listMode, setListMode] = useState<"list" | "map">("list");

  const { data: myMasjid } = useMasjid(primaryMasjidId, lat, lng);
  const { data: masjids, isLoading, isError, refetch } = useNearbyMasjids(lat, lng, 50);

  const prayerState = useMemo(
    () => getNextPrayerState(lat, lng, new Date(), prayerMethod, asrSchool, prayerAdjustments),
    [lat, lng, prayerMethod, asrSchool, prayerAdjustments],
  );

  const rows: Array<{ key: PrayerKey; label: string; jamaatKey?: JamaatPrayerKey }> = [
    { key: "fajr", label: "Fajr", jamaatKey: "fajr" },
    { key: "sunrise", label: "Sunrise" },
    {
      key: "dhuhr",
      label: prayerState.today.isFriday ? "Jumu’ah / Dhuhr" : "Dhuhr",
      jamaatKey: prayerState.today.isFriday ? "jumuah" : "dhuhr",
    },
    { key: "asr", label: "Asr", jamaatKey: "asr" },
    { key: "maghrib", label: "Maghrib", jamaatKey: "maghrib" },
    { key: "isha", label: "Isha", jamaatKey: "isha" },
  ];

  return (
    <div className="space-y-5 px-4 pb-24 pt-5 pt-safe">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ink)]">
          Worship & Masjid
        </h1>
        <div className="flex gap-2">
          <Link
            href="/masjid/qibla"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--ink)]"
          >
            <IconCompass size={17} stroke={1.8} />
            Qibla
          </Link>
          <Link
            href="/masjid/announcements"
            aria-label="Announcements"
            className="inline-flex min-h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)]"
          >
            <IconBell size={17} stroke={1.8} />
          </Link>
        </div>
      </header>

      <PrayerHeroCard myMasjid={myMasjid} />

      {/* Today's timeline */}
      <Card className="space-y-3 p-4">
        <SegmentedControl<"calculated" | "jamaat">
          options={[
            { value: "calculated", label: "Calculated" },
            {
              value: "jamaat",
              label: myMasjid ? `Jamaat · ${myMasjid.name.replace(/^Demo\s+/, "").split("(")[0]?.trim()}` : "Jamaat",
            },
          ]}
          value={timeMode}
          onChange={setTimeMode}
        />

        <ul className="divide-y divide-[var(--border)]">
          {rows.map((row) => {
            const isCurrent = prayerState.currentPrayer === row.key;
            const calcTime = formatClockTime(prayerState.today.times[row.key]);
            const jamaatEntry = row.jamaatKey
              ? myMasjid?.jamaatTimes.find((j) => j.prayer === row.jamaatKey)
              : undefined;
            const displayTime =
              timeMode === "jamaat" && jamaatEntry ? formatTime12h(jamaatEntry.time) : calcTime;
            return (
              <li
                key={row.key}
                className={`flex min-h-11 items-center justify-between px-2 py-2 ${isCurrent ? "rounded-xl bg-[var(--mint)] font-semibold text-[var(--mint-ink)]" : "text-[var(--ink)]"}`}
              >
                <span className="text-[15px]">{row.label}</span>
                <span className="tabular-nums text-[15px]">
                  {timeMode === "jamaat" && !jamaatEntry ? "—" : displayTime}
                </span>
              </li>
            );
          })}
        </ul>

        <p className="text-center text-[12px] text-[var(--ink-2)]">
          Calculated times ({prayerMethod}, {asrSchool}). Please follow your local masjid.
        </p>
      </Card>

      {/* Nearby masjids */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--ink)]">Nearby masjids</h2>
          <div className="w-32">
            <SegmentedControl<"list" | "map">
              options={[
                { value: "list", label: "List" },
                { value: "map", label: "Map" },
              ]}
              value={listMode}
              onChange={setListMode}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 rounded-2xl" />
            <Skeleton className="h-28 rounded-2xl" />
          </div>
        ) : isError ? (
          <ErrorState onRetry={() => refetch()} />
        ) : listMode === "map" ? (
          <SafeMapView
            center={[lat, lng]}
            height={300}
            markers={(masjids ?? []).map((m) => ({
              id: m.id,
              lat: m.lat,
              lng: m.lng,
              title: m.name,
              subtitle: m.locality,
            }))}
          />
        ) : (
          <div className="space-y-3">
            {(masjids ?? []).map((m) => (
              <Link key={m.id} href={`/masjid/${m.id}`} className="block">
                <Card className="space-y-2.5 p-4 hover:border-[var(--border-strong)]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {m.photoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={m.photoUrl}
                          alt={m.name}
                          className="h-10 w-10 shrink-0 rounded-xl border border-[var(--border)] object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--mint)] text-[var(--mint-ink)]">
                          <IconBuildingMosque size={20} stroke={1.7} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-[16px] font-semibold text-[var(--ink)]">
                          {m.name}
                        </h3>
                        <p className="text-[13px] text-[var(--ink-2)]">
                          {m.locality} · {formatDistanceKm(m.distanceKm)}
                        </p>
                      </div>
                    </div>
                    {m.verified ? <VerifiedBadge kind="masjid" verifiedAt={m.verifiedAt} /> : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {m.nextJamaat ? (
                      <Badge variant="open">
                        Next: {m.nextJamaat.prayer === "jumuah" ? "Jumu’ah" : PRAYER_LABELS[m.nextJamaat.prayer as PrayerKey] ?? m.nextJamaat.prayer}{" "}
                        {formatTime12h(m.nextJamaat.time)}
                      </Badge>
                    ) : null}
                    {m.facilities.slice(0, 3).map((f) => (
                      <Badge key={f} variant="neutral">
                        {FACILITY_SHORT[f]}
                      </Badge>
                    ))}
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
