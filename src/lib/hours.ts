import { APP_CONFIG } from "@/config/app";
import type { WeekdayKey, WeeklyHours } from "@/domain/types";

const WEEKDAYS_ORDER: WeekdayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const SHORT_DAY_MAP: Record<string, WeekdayKey> = {
  Sun: "sun",
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
};

export const WEEKDAY_LABELS: Record<WeekdayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr ?? 0);
  const m = Number(mStr ?? 0);
  return h * 60 + m;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr ?? 0);
  const m = Number(mStr ?? 0);
  const period = h >= 12 ? "PM" : "AM";
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${String(m).padStart(2, "0")} ${period}`;
}

export function getLocalDayAndMinutes(
  now: Date,
  timezone = APP_CONFIG.timezone,
): { dayKey: WeekdayKey; prevDayKey: WeekdayKey; minutes: number } {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const wkStr = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  let hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  if (hour === 24) hour = 0;
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);

  const dayKey = SHORT_DAY_MAP[wkStr] ?? "mon";
  const idx = WEEKDAYS_ORDER.indexOf(dayKey);
  const prevDayKey = WEEKDAYS_ORDER[(idx + 6) % 7] ?? "sun";
  return { dayKey, prevDayKey, minutes: hour * 60 + minute };
}

export interface OpenNowResult {
  isOpen: boolean;
  closesSoon: boolean;
  statusLabel: string;
  todaySummary: string;
  closingTime?: string;
}

export function evaluateOpenNow(
  hours: WeeklyHours,
  now: Date = new Date(),
  timezone = APP_CONFIG.timezone,
): OpenNowResult {
  if (hours.mode === "24h") {
    return {
      isOpen: true,
      closesSoon: false,
      statusLabel: "Open 24 hours",
      todaySummary: "Open 24 hours",
    };
  }

  if (hours.mode === "appointment") {
    return {
      isOpen: false,
      closesSoon: false,
      statusLabel: "By appointment",
      todaySummary: "By appointment",
    };
  }

  const { dayKey, prevDayKey, minutes } = getLocalDayAndMinutes(now, timezone);
  const todaySchedule = hours.days[dayKey];
  const prevSchedule = hours.days[prevDayKey];

  const todaySummary =
    todaySchedule.closed || todaySchedule.ranges.length === 0
      ? "Closed today"
      : todaySchedule.ranges
          .map((r) => `${formatTime12h(r.open)} – ${formatTime12h(r.close)}`)
          .join(", ");

  // Check if carried over from previous day's overnight range (e.g., 18:00 - 02:00)
  if (!prevSchedule.closed) {
    for (const range of prevSchedule.ranges) {
      const start = parseTimeToMinutes(range.open);
      const end = parseTimeToMinutes(range.close);
      if (end <= start && minutes < end) {
        const minsLeft = end - minutes;
        const closesSoon = minsLeft <= APP_CONFIG.closesSoonMinutes;
        return {
          isOpen: true,
          closesSoon,
          closingTime: formatTime12h(range.close),
          statusLabel: closesSoon
            ? `Closes soon · ${formatTime12h(range.close)}`
            : `Open until ${formatTime12h(range.close)}`,
          todaySummary,
        };
      }
    }
  }

  if (!todaySchedule.closed) {
    for (const range of todaySchedule.ranges) {
      const start = parseTimeToMinutes(range.open);
      const end = parseTimeToMinutes(range.close);
      if (end > start) {
        if (minutes >= start && minutes < end) {
          const minsLeft = end - minutes;
          const closesSoon = minsLeft <= APP_CONFIG.closesSoonMinutes;
          return {
            isOpen: true,
            closesSoon,
            closingTime: formatTime12h(range.close),
            statusLabel: closesSoon
              ? `Closes soon · ${formatTime12h(range.close)}`
              : `Open until ${formatTime12h(range.close)}`,
            todaySummary,
          };
        }
      } else {
        // Overnight range starting today
        if (minutes >= start) {
          return {
            isOpen: true,
            closesSoon: false,
            closingTime: formatTime12h(range.close),
            statusLabel: `Open until ${formatTime12h(range.close)}`,
            todaySummary,
          };
        }
      }
    }

    // Check next range opening later today
    const upcoming = todaySchedule.ranges
      .map((r) => ({ start: parseTimeToMinutes(r.open), raw: r.open }))
      .filter((r) => r.start > minutes)
      .sort((a, b) => a.start - b.start)[0];
    if (upcoming) {
      return {
        isOpen: false,
        closesSoon: false,
        statusLabel: `Opens at ${formatTime12h(upcoming.raw)}`,
        todaySummary,
      };
    }
  }

  // Otherwise find next open day
  const startIdx = WEEKDAYS_ORDER.indexOf(dayKey);
  for (let i = 1; i <= 7; i++) {
    const nextDay = WEEKDAYS_ORDER[(startIdx + i) % 7];
    if (!nextDay) continue;
    const sched = hours.days[nextDay];
    if (!sched.closed && sched.ranges[0]) {
      const dayLabel = i === 1 ? "tomorrow" : nextDay.charAt(0).toUpperCase() + nextDay.slice(1);
      return {
        isOpen: false,
        closesSoon: false,
        statusLabel: `Closed · Opens ${dayLabel} ${formatTime12h(sched.ranges[0].open)}`,
        todaySummary,
      };
    }
  }

  return {
    isOpen: false,
    closesSoon: false,
    statusLabel: "Closed",
    todaySummary,
  };
}

export function createPresetHours(
  preset: "mon_sat_9_8" | "every_day" | "24h" | "appointment",
): WeeklyHours {
  const mkDay = (closed: boolean, open = "09:00", close = "20:00") => ({
    closed,
    ranges: closed ? [] : [{ open, close }],
  });

  if (preset === "24h") {
    return {
      mode: "24h",
      days: {
        mon: mkDay(false, "00:00", "23:59"),
        tue: mkDay(false, "00:00", "23:59"),
        wed: mkDay(false, "00:00", "23:59"),
        thu: mkDay(false, "00:00", "23:59"),
        fri: mkDay(false, "00:00", "23:59"),
        sat: mkDay(false, "00:00", "23:59"),
        sun: mkDay(false, "00:00", "23:59"),
      },
    };
  }

  if (preset === "appointment") {
    return {
      mode: "appointment",
      days: {
        mon: mkDay(true),
        tue: mkDay(true),
        wed: mkDay(true),
        thu: mkDay(true),
        fri: mkDay(true),
        sat: mkDay(true),
        sun: mkDay(true),
      },
    };
  }

  if (preset === "every_day") {
    return {
      mode: "custom",
      days: {
        mon: mkDay(false, "09:00", "22:00"),
        tue: mkDay(false, "09:00", "22:00"),
        wed: mkDay(false, "09:00", "22:00"),
        thu: mkDay(false, "09:00", "22:00"),
        fri: mkDay(false, "09:00", "22:00"),
        sat: mkDay(false, "09:00", "22:00"),
        sun: mkDay(false, "09:00", "22:00"),
      },
    };
  }

  return {
    mode: "custom",
    days: {
      mon: mkDay(false, "09:00", "20:00"),
      tue: mkDay(false, "09:00", "20:00"),
      wed: mkDay(false, "09:00", "20:00"),
      thu: mkDay(false, "09:00", "20:00"),
      fri: mkDay(false, "09:00", "20:00"),
      sat: mkDay(false, "09:00", "20:00"),
      sun: mkDay(true),
    },
  };
}
