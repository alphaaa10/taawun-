import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
} from "adhan";
import { APP_CONFIG } from "@/config/app";
import type {
  AsrSchoolId,
  JamaatPrayerKey,
  JamaatTimeEntry,
  PrayerAdjustments,
  PrayerKey,
  PrayerMethodId,
} from "@/domain/types";
import { parseTimeToMinutes } from "./hours";

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: "Fajr",
  sunrise: "Sunrise",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};

export const PRAYER_METHOD_OPTIONS: { id: PrayerMethodId; label: string }[] = [
  { id: "Karachi", label: "University of Islamic Sciences, Karachi" },
  { id: "MuslimWorldLeague", label: "Muslim World League" },
  { id: "UmmAlQura", label: "Umm al-Qura (Makkah)" },
  { id: "Egyptian", label: "Egyptian General Authority" },
  { id: "NorthAmerica", label: "ISNA (North America)" },
  { id: "Dubai", label: "Dubai" },
  { id: "Singapore", label: "Singapore" },
];

export const DEFAULT_ADJUSTMENTS: PrayerAdjustments = {
  fajr: 0,
  dhuhr: 0,
  asr: 0,
  maghrib: 0,
  isha: 0,
};

function getCalculationParams(
  method: PrayerMethodId,
  asrSchool: AsrSchoolId,
  adjustments: PrayerAdjustments,
) {
  const params = (() => {
    switch (method) {
      case "Karachi":
        return CalculationMethod.Karachi();
      case "MuslimWorldLeague":
        return CalculationMethod.MuslimWorldLeague();
      case "UmmAlQura":
        return CalculationMethod.UmmAlQura();
      case "Egyptian":
        return CalculationMethod.Egyptian();
      case "NorthAmerica":
        return CalculationMethod.NorthAmerica();
      case "Dubai":
        return CalculationMethod.Dubai();
      case "Singapore":
        return CalculationMethod.Singapore();
      default:
        return CalculationMethod.Karachi();
    }
  })();

  params.madhab = asrSchool === "Hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  params.adjustments = {
    fajr: adjustments.fajr,
    sunrise: 0,
    dhuhr: adjustments.dhuhr,
    asr: adjustments.asr,
    maghrib: adjustments.maghrib,
    isha: adjustments.isha,
  };
  return params;
}

export interface ComputedPrayerDay {
  date: Date;
  isFriday: boolean;
  times: Record<PrayerKey, Date>;
}

export interface NextPrayerState {
  currentPrayer: PrayerKey;
  nextPrayer: PrayerKey;
  nextPrayerLabel: string;
  nextPrayerTime: Date;
  prevPrayerTime: Date;
  countdownMs: number;
  countdownText: string;
  progress: number; // 0 to 1
  isTomorrowFajr: boolean;
  today: ComputedPrayerDay;
}

export function isFridayInTimezone(date: Date, timezone = APP_CONFIG.timezone): boolean {
  const wd = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
  }).format(date);
  return wd === "Fri";
}

export function computePrayerTimesForDate(
  lat: number,
  lng: number,
  date: Date,
  method: PrayerMethodId = "Karachi",
  asrSchool: AsrSchoolId = "Hanafi",
  adjustments: PrayerAdjustments = DEFAULT_ADJUSTMENTS,
  timezone = APP_CONFIG.timezone,
): ComputedPrayerDay {
  const coords = new Coordinates(lat, lng);
  const params = getCalculationParams(method, asrSchool, adjustments);
  const pt = new PrayerTimes(coords, date, params);

  return {
    date,
    isFriday: isFridayInTimezone(date, timezone),
    times: {
      fajr: pt.fajr,
      sunrise: pt.sunrise,
      dhuhr: pt.dhuhr,
      asr: pt.asr,
      maghrib: pt.maghrib,
      isha: pt.isha,
    },
  };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  }
  return `${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

export function formatClockTime(date: Date, timezone = APP_CONFIG.timezone): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .toUpperCase();
}

export function getNextPrayerState(
  lat: number,
  lng: number,
  now: Date = new Date(),
  method: PrayerMethodId = "Karachi",
  asrSchool: AsrSchoolId = "Hanafi",
  adjustments: PrayerAdjustments = DEFAULT_ADJUSTMENTS,
  timezone = APP_CONFIG.timezone,
): NextPrayerState {
  const today = computePrayerTimesForDate(
    lat,
    lng,
    now,
    method,
    asrSchool,
    adjustments,
    timezone,
  );
  const yesterdayDate = new Date(now.getTime() - 86400000);
  const tomorrowDate = new Date(now.getTime() + 86400000);
  const yesterday = computePrayerTimesForDate(
    lat,
    lng,
    yesterdayDate,
    method,
    asrSchool,
    adjustments,
    timezone,
  );
  const tomorrow = computePrayerTimesForDate(
    lat,
    lng,
    tomorrowDate,
    method,
    asrSchool,
    adjustments,
    timezone,
  );

  const nowMs = now.getTime();
  const sequence: { key: PrayerKey; time: Date }[] = [
    { key: "fajr", time: today.times.fajr },
    { key: "sunrise", time: today.times.sunrise },
    { key: "dhuhr", time: today.times.dhuhr },
    { key: "asr", time: today.times.asr },
    { key: "maghrib", time: today.times.maghrib },
    { key: "isha", time: today.times.isha },
  ];

  // After Isha -> next prayer is tomorrow's Fajr
  if (nowMs >= today.times.isha.getTime()) {
    const prevTime = today.times.isha;
    const nextTime = tomorrow.times.fajr;
    const total = Math.max(1, nextTime.getTime() - prevTime.getTime());
    const elapsed = Math.max(0, Math.min(total, nowMs - prevTime.getTime()));
    const countdownMs = Math.max(0, nextTime.getTime() - nowMs);
    return {
      currentPrayer: "isha",
      nextPrayer: "fajr",
      nextPrayerLabel: "Fajr",
      nextPrayerTime: nextTime,
      prevPrayerTime: prevTime,
      countdownMs,
      countdownText: formatCountdown(countdownMs),
      progress: elapsed / total,
      isTomorrowFajr: true,
      today,
    };
  }

  // Before Fajr -> next prayer is today's Fajr (elapsed from yesterday's Isha)
  if (nowMs < today.times.fajr.getTime()) {
    const prevTime = yesterday.times.isha;
    const nextTime = today.times.fajr;
    const total = Math.max(1, nextTime.getTime() - prevTime.getTime());
    const elapsed = Math.max(0, Math.min(total, nowMs - prevTime.getTime()));
    const countdownMs = Math.max(0, nextTime.getTime() - nowMs);
    return {
      currentPrayer: "isha",
      nextPrayer: "fajr",
      nextPrayerLabel: "Fajr",
      nextPrayerTime: nextTime,
      prevPrayerTime: prevTime,
      countdownMs,
      countdownText: formatCountdown(countdownMs),
      progress: elapsed / total,
      isTomorrowFajr: false,
      today,
    };
  }

  // Between Fajr and Isha (skip Sunrise as "next prayer" target, use it as current window only)
  const obligSequence: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  for (let i = 0; i < obligSequence.length - 1; i++) {
    const currKey = obligSequence[i]!;
    const nextKey = obligSequence[i + 1]!;
    const currTime = today.times[currKey];
    const nextTime = today.times[nextKey];
    if (nowMs >= currTime.getTime() && nowMs < nextTime.getTime()) {
      const total = Math.max(1, nextTime.getTime() - currTime.getTime());
      const elapsed = Math.max(0, Math.min(total, nowMs - currTime.getTime()));
      const countdownMs = Math.max(0, nextTime.getTime() - nowMs);
      const isJumuah = nextKey === "dhuhr" && today.isFriday;
      const currentAfterSunrise =
        currKey === "fajr" && nowMs >= today.times.sunrise.getTime();
      return {
        currentPrayer: currentAfterSunrise ? "sunrise" : currKey,
        nextPrayer: nextKey,
        nextPrayerLabel: isJumuah ? "Jumu’ah" : PRAYER_LABELS[nextKey],
        nextPrayerTime: nextTime,
        prevPrayerTime: currTime,
        countdownMs,
        countdownText: formatCountdown(countdownMs),
        progress: elapsed / total,
        isTomorrowFajr: false,
        today,
      };
    }
  }

  // Fallback
  const last = sequence[0]!;
  return {
    currentPrayer: "fajr",
    nextPrayer: last.key,
    nextPrayerLabel: PRAYER_LABELS[last.key],
    nextPrayerTime: last.time,
    prevPrayerTime: yesterday.times.isha,
    countdownMs: 0,
    countdownText: "00m 00s",
    progress: 0,
    isTomorrowFajr: false,
    today,
  };
}

export interface HijriDateInfo {
  day: number;
  month: number;
  monthName: string;
  year: number;
  formatted: string;
  isRamadan: boolean;
}

const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi’ al-Awwal",
  "Rabi’ al-Thani",
  "Jumada al-Ula",
  "Jumada al-Akhirah",
  "Rajab",
  "Sha’ban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qi’dah",
  "Dhu al-Hijjah",
];

export function getHijriDate(
  date: Date = new Date(),
  offsetDays = 0,
  timezone = APP_CONFIG.timezone,
): HijriDateInfo {
  const clampedOffset = Math.max(-2, Math.min(2, Math.round(offsetDays)));
  const adjusted = new Date(date.getTime() + clampedOffset * 86400000);

  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    timeZone: timezone,
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });

  const parts = fmt.formatToParts(adjusted);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  const rawYear = parts.find((p) => p.type === "year")?.value ?? "1448";
  const year = Number(rawYear.replace(/\D/g, "")) || 1448;
  const monthName = HIJRI_MONTHS[month - 1] ?? `Month ${month}`;

  return {
    day,
    month,
    monthName,
    year,
    formatted: `${day} ${monthName} ${year} AH`,
    isRamadan: month === 9,
  };
}

export function getGregorianDate(date: Date = new Date(), timezone = APP_CONFIG.timezone): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function getNextJamaatFromTable(
  jamaatTimes: JamaatTimeEntry[],
  now: Date = new Date(),
  timezone = APP_CONFIG.timezone,
): { prayer: JamaatPrayerKey; time: string } | undefined {
  const order: JamaatPrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  const isFri = isFridayInTimezone(now, timezone);

  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  let hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const nowMinutes = hour * 60 + minute;

  const lookup = new Map<JamaatPrayerKey, JamaatTimeEntry>();
  for (const j of jamaatTimes) {
    lookup.set(j.prayer, j);
  }

  for (const key of order) {
    const effectiveKey: JamaatPrayerKey =
      key === "dhuhr" && isFri && lookup.has("jumuah") ? "jumuah" : key;
    const entry = lookup.get(effectiveKey);
    if (!entry) continue;
    const entryMin = parseTimeToMinutes(entry.time);
    if (entryMin > nowMinutes) {
      return { prayer: effectiveKey, time: entry.time };
    }
  }

  const fajr = lookup.get("fajr");
  return fajr ? { prayer: "fajr", time: fajr.time } : undefined;
}
