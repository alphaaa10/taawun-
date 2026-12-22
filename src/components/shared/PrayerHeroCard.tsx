"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { IconBuildingMosque, IconCompass, IconMoonStars } from "@tabler/icons-react";
import { formatTime12h } from "@/lib/hours";
import {
  formatClockTime,
  formatCountdown,
  getHijriDate,
  getNextPrayerState,
} from "@/lib/prayer";
import type { Masjid } from "@/domain/types";
import { useActiveLocation, useUiStore } from "@/store/ui-store";

export function PrayerHeroCard({
  myMasjid,
  showQuickActions = false,
}: {
  myMasjid?: Masjid | null;
  showQuickActions?: boolean;
}) {
  const { locality, lat, lng } = useActiveLocation();
  const prayerMethod = useUiStore((s) => s.prayerMethod);
  const asrSchool = useUiStore((s) => s.asrSchool);
  const prayerAdjustments = useUiStore((s) => s.prayerAdjustments);
  const hijriOffset = useUiStore((s) => s.hijriOffset);

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const initTimer = setTimeout(() => setNow(new Date()), 0);
    let interval: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (interval) return;
      interval = setInterval(() => {
        if (document.visibilityState === "visible") {
          setNow(new Date());
        }
      }, 1000);
    };
    const stop = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
    const onVis = () => {
      if (document.visibilityState === "visible") {
        setNow(new Date());
        start();
      } else {
        stop();
      }
    };

    start();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(initTimer);
      stop();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!now) {
    return (
      <div className="h-[158px] w-full rounded-2xl bg-[var(--ink)] p-5 text-white">
        <div className="h-4 w-28 rounded bg-white/15" />
        <div className="mt-3 h-8 w-44 rounded bg-white/15" />
        <div className="mt-5 h-1.5 w-full rounded-full bg-white/15" />
      </div>
    );
  }

  const state = getNextPrayerState(lat, lng, now, prayerMethod, asrSchool, prayerAdjustments);
  const hijri = getHijriDate(now, hijriOffset);

  const jamaatKey = state.nextPrayer === "dhuhr" && state.today.isFriday ? "jumuah" : state.nextPrayer;
  const jamaatEntry = myMasjid?.jamaatTimes.find((j) => j.prayer === jamaatKey);

  const sehriCountdown =
    hijri.isRamadan
      ? now.getTime() < state.today.times.fajr.getTime()
        ? { label: "Sehri ends in", time: formatClockTime(state.today.times.fajr), cd: formatCountdown(state.today.times.fajr.getTime() - now.getTime()) }
        : now.getTime() < state.today.times.maghrib.getTime()
          ? { label: "Iftar in", time: formatClockTime(state.today.times.maghrib), cd: formatCountdown(state.today.times.maghrib.getTime() - now.getTime()) }
          : null
      : null;

  return (
    <div className="space-y-3">
      {hijri.isRamadan && sehriCountdown ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--champagne)]/40 bg-[var(--cream)] px-4 py-3 text-[var(--cream-ink)]">
          <div className="flex items-center gap-2.5">
            <IconMoonStars size={20} stroke={1.8} />
            <div>
              <div className="text-[12px] font-medium opacity-80">Ramadan Mubarak · {sehriCountdown.label}</div>
              <div className="text-[16px] font-semibold">{sehriCountdown.cd}</div>
            </div>
          </div>
          <div className="text-end text-[13px]">
            <div className="font-medium">{sehriCountdown.time}</div>
            <div className="text-[11px] opacity-80">Check masjid for Taraweeh</div>
          </div>
        </div>
      ) : null}

      <section
        aria-label="Next prayer countdown"
        className="rounded-2xl bg-[var(--ink)] p-5 text-white"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12px] font-medium tracking-wide text-white/70">
              Next prayer · {locality.name}
            </div>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="text-[28px] font-semibold leading-tight tracking-tight">
                {state.nextPrayerLabel}
              </span>
              <span className="text-[18px] font-medium text-[var(--champagne)]">
                {formatClockTime(state.nextPrayerTime)}
              </span>
            </div>
          </div>
          <div className="text-end">
            <div className="text-[12px] text-white/70">
              {state.isTomorrowFajr ? "Tomorrow in" : "Starts in"}
            </div>
            <div className="mt-0.5 font-mono text-[16px] font-semibold tabular-nums text-white">
              {state.countdownText}
            </div>
          </div>
        </div>

        {/* Champagne progress bar */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[var(--champagne)] transition-all duration-500 ease-out"
            style={{ width: `${Math.max(2, Math.round(state.progress * 100))}%` }}
          />
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 text-[13px] text-white/80">
          <div className="flex min-w-0 items-center gap-1.5">
            <IconBuildingMosque size={16} stroke={1.7} className="shrink-0 text-[var(--champagne)]" aria-hidden="true" />
            <span className="truncate">
              {myMasjid && jamaatEntry
                ? `Jamaat ${formatTime12h(jamaatEntry.time)} · ${myMasjid.name.replace(/^Demo\s+/, "")}`
                : "Calculated time · Set your masjid"}
            </span>
          </div>
          {showQuickActions ? (
            <Link
              href="/masjid/qibla"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#FDE68A]/90 bg-gradient-to-br from-[#F5C542] via-[#FDE68A] to-white px-3.5 py-2 text-[13px] font-semibold text-[#3D2E05] shadow-[0_0_16px_rgba(245,197,66,0.55)] transition-all hover:shadow-[0_0_24px_rgba(253,230,138,0.85)] active:scale-[0.98]"
            >
              <IconCompass size={16} stroke={2} />
              Qibla
            </Link>
          ) : null}
        </div>
      </section>
    </div>
  );
}
