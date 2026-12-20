"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_CONFIG } from "@/config/app";
import type { VolunteerSkill, WeekdayKey } from "@/domain/types";
import { volunteerSchema } from "@/domain/schemas";
import { useNearbyMasjids, useRegisterVolunteer, useSession } from "@/hooks/use-queries";
import { useActiveLocation, useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Chip, Switch } from "@/components/ui/primitives";

const SKILLS: Array<{ id: VolunteerSkill; label: string }> = [
  { id: "deliver_food", label: "Deliver food" },
  { id: "transport", label: "Transport" },
  { id: "medical_help", label: "Medical help" },
  { id: "teaching", label: "Teaching" },
  { id: "other", label: "Other" },
];

const DAYS: Array<{ id: WeekdayKey; label: string }> = [
  { id: "mon", label: "Mon" },
  { id: "tue", label: "Tue" },
  { id: "wed", label: "Wed" },
  { id: "thu", label: "Thu" },
  { id: "fri", label: "Fri" },
  { id: "sat", label: "Sat" },
  { id: "sun", label: "Sun" },
];

export default function VolunteerRegisterPage() {
  const router = useRouter();
  const { locality, lat, lng } = useActiveLocation();
  const { data: session } = useSession();
  const { data: masjids } = useNearbyMasjids(lat, lng, 30);
  const register = useRegisterVolunteer();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const [skills, setSkills] = useState<VolunteerSkill[]>(["deliver_food"]);
  const [areas, setAreas] = useState<string[]>([locality.name]);
  const [days, setDays] = useState<WeekdayKey[]>(["sat", "sun"]);
  const [slots, setSlots] = useState<Array<"morning" | "afternoon" | "evening">>(["morning"]);
  const [hasVehicle, setHasVehicle] = useState(false);
  const [phone, setPhone] = useState("");
  const [masjidId, setMasjidId] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!session) {
      setAuthSheetOpen(true);
      return;
    }
    const parsed = volunteerSchema.safeParse({
      skills,
      areas,
      days,
      slots,
      hasVehicle,
      phone,
      masjidId: masjidId || masjids?.[0]?.id || "",
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Check your entries.");
      return;
    }
    await register.mutateAsync({
      userId: session.userId,
      userName: session.profile.displayName,
      input: parsed.data,
    });
    pushToast("Registered! Your masjid admin will verify you.", "success");
    router.push("/me/volunteer");
  };

  return (
    <div className="min-h-dvh pb-20">
      <TopBar title="Volunteer network" backHref="/charity" />
      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        <Card className="space-y-2 bg-[var(--mint)]/70 p-4 text-[var(--mint-ink)]">
          <h2 className="text-[17px] font-semibold text-[var(--ink)]">Lend a quiet, helping hand</h2>
          <p className="text-[13px]">
            A verified masjid approves volunteers. You will only see the minimum details needed for assigned tasks.
          </p>
        </Card>

        <Card className="space-y-4 p-4">
          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">How can you help?</p>
            <div className="flex flex-wrap gap-2">
              {SKILLS.map((s) => {
                const active = skills.includes(s.id);
                return (
                  <Chip
                    key={s.id}
                    selected={active}
                    onClick={() =>
                      setSkills((prev) => (active ? prev.filter((x) => x !== s.id) : [...prev, s.id]))
                    }
                  >
                    {s.label}
                  </Chip>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Areas served (up to 3)</p>
            <div className="flex flex-wrap gap-2">
              {APP_CONFIG.localities.map((l) => {
                const active = areas.includes(l.name);
                return (
                  <Chip
                    key={l.id}
                    selected={active}
                    onClick={() =>
                      setAreas((prev) =>
                        active ? prev.filter((x) => x !== l.name) : prev.length < 3 ? [...prev, l.name] : prev,
                      )
                    }
                  >
                    {l.name}
                  </Chip>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Available days</p>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => {
                const active = days.includes(d.id);
                return (
                  <Chip
                    key={d.id}
                    selected={active}
                    onClick={() =>
                      setDays((prev) => (active ? prev.filter((x) => x !== d.id) : [...prev, d.id]))
                    }
                  >
                    {d.label}
                  </Chip>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Time slots</p>
            <div className="flex flex-wrap gap-2">
              {(["morning", "afternoon", "evening"] as const).map((slot) => {
                const active = slots.includes(slot);
                return (
                  <Chip
                    key={slot}
                    selected={active}
                    onClick={() =>
                      setSlots((prev) => (active ? prev.filter((x) => x !== slot) : [...prev, slot]))
                    }
                  >
                    {slot.charAt(0).toUpperCase() + slot.slice(1)}
                  </Chip>
                );
              })}
            </div>
          </div>

          <Switch label="I have a vehicle" checked={hasVehicle} onChange={setHasVehicle} />

          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number * (e.g. +91 98200 12345)"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
          />

          <select
            aria-label="Masjid for verification"
            value={masjidId || masjids?.[0]?.id || ""}
            onChange={(e) => setMasjidId(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
          >
            {(masjids ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                Verify with {m.name}
              </option>
            ))}
          </select>
        </Card>

        {errorMsg ? (
          <p role="alert" className="rounded-xl bg-[var(--danger-bg)] p-3 text-[13px] text-[var(--danger)]">
            {errorMsg}
          </p>
        ) : null}

        <Button type="submit" fullWidth size="lg" disabled={register.isPending}>
          {register.isPending ? "Submitting…" : "Register as volunteer"}
        </Button>
      </form>
    </div>
  );
}
