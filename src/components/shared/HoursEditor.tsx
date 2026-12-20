"use client";

import React from "react";
import type { WeekdayKey, WeeklyHours } from "@/domain/types";
import { createPresetHours, WEEKDAY_LABELS } from "@/lib/hours";
import { Button, Chip, Switch } from "@/components/ui/primitives";

const DAY_KEYS: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export function HoursEditor({
  value,
  onChange,
}: {
  value: WeeklyHours;
  onChange: (next: WeeklyHours) => void;
}) {
  const applyPreset = (preset: "mon_sat_9_8" | "every_day" | "24h" | "appointment") => {
    onChange(createPresetHours(preset));
  };

  const updateDay = (day: WeekdayKey, patch: Partial<WeeklyHours["days"][WeekdayKey]>) => {
    onChange({
      ...value,
      mode: "custom",
      days: {
        ...value.days,
        [day]: { ...value.days[day], ...patch },
      },
    });
  };

  const updateRange = (day: WeekdayKey, idx: number, field: "open" | "close", time: string) => {
    const nextRanges = value.days[day].ranges.map((r, i) =>
      i === idx ? { ...r, [field]: time } : r,
    );
    updateDay(day, { ranges: nextRanges });
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-[13px] font-medium text-[var(--ink-2)]">Quick presets</p>
        <div className="flex flex-wrap gap-2">
          <Chip onClick={() => applyPreset("mon_sat_9_8")}>Mon–Sat, 9–8</Chip>
          <Chip onClick={() => applyPreset("every_day")}>Every day</Chip>
          <Chip selected={value.mode === "24h"} onClick={() => applyPreset("24h")}>
            24 hours
          </Chip>
          <Chip selected={value.mode === "appointment"} onClick={() => applyPreset("appointment")}>
            By appointment
          </Chip>
        </div>
      </div>

      {value.mode === "custom" ? (
        <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {DAY_KEYS.map((day) => {
            const sched = value.days[day];
            return (
              <div key={day} className="space-y-2 p-3.5">
                <Switch
                  label={WEEKDAY_LABELS[day]}
                  checked={!sched.closed}
                  onChange={(open) =>
                    updateDay(day, {
                      closed: !open,
                      ranges: open && sched.ranges.length === 0 ? [{ open: "09:00", close: "20:00" }] : sched.ranges,
                    })
                  }
                />
                {!sched.closed ? (
                  <div className="space-y-2 pt-1">
                    {sched.ranges.map((range, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="time"
                          aria-label={`${WEEKDAY_LABELS[day]} open time`}
                          value={range.open}
                          onChange={(e) => updateRange(day, idx, "open", e.target.value)}
                          className="min-h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--page)] px-2.5 text-[14px] text-[var(--ink)]"
                        />
                        <span className="text-[13px] text-[var(--ink-2)]">to</span>
                        <input
                          type="time"
                          aria-label={`${WEEKDAY_LABELS[day]} close time`}
                          value={range.close}
                          onChange={(e) => updateRange(day, idx, "close", e.target.value)}
                          className="min-h-10 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--page)] px-2.5 text-[14px] text-[var(--ink)]"
                        />
                        {sched.ranges.length > 1 ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              updateDay(day, {
                                ranges: sched.ranges.filter((_, i) => i !== idx),
                              })
                            }
                          >
                            Remove
                          </Button>
                        ) : null}
                      </div>
                    ))}
                    {sched.ranges.length < 2 ? (
                      <button
                        type="button"
                        onClick={() =>
                          updateDay(day, {
                            ranges: [...sched.ranges, { open: "16:00", close: "21:00" }],
                          })
                        }
                        className="text-[13px] font-medium text-[var(--indigo)] cursor-pointer"
                      >
                        + Add split shift
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--page)] p-3.5 text-[14px] text-[var(--ink-2)]">
          {value.mode === "24h"
            ? "Shown as Open 24 hours every day."
            : "Shown as By appointment only."}
        </div>
      )}
    </div>
  );
}
