"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { IconBell, IconBuildingMosque, IconCheck, IconMapPin } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import { PRAYER_METHOD_OPTIONS } from "@/lib/prayer";
import type { AsrSchoolId, PrayerMethodId } from "@/domain/types";
import { useUiStore } from "@/store/ui-store";
import { Button, Card, SegmentedControl, Stepper, Switch } from "@/components/ui/primitives";

export default function OnboardingPage() {
  const router = useRouter();
  const selectedLocalityId = useUiStore((s) => s.selectedLocalityId);
  const setLocality = useUiStore((s) => s.setLocality);
  const prayerMethod = useUiStore((s) => s.prayerMethod);
  const asrSchool = useUiStore((s) => s.asrSchool);
  const setPrayerSettings = useUiStore((s) => s.setPrayerSettings);
  const setHasCompletedOnboarding = useUiStore((s) => s.setHasCompletedOnboarding);
  const pushToast = useUiStore((s) => s.pushToast);

  const [step, setStep] = useState(1);
  const [prayerAlerts, setPrayerAlerts] = useState(true);
  const [janazaAlerts, setJanazaAlerts] = useState(true);

  const finish = () => {
    setHasCompletedOnboarding(true);
    pushToast("Assalamu alaikum. Welcome to Taawun.", "success");
    router.replace("/");
  };

  return (
    <div className="flex min-h-dvh flex-col px-5 py-8">
      <div className="mb-6 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/taawun-dome.svg" alt="" className="h-9 w-12" />
        <div>
          <div className="text-[18px] font-semibold text-[var(--ink)]">Taawun</div>
          <div className="font-arabic text-[13px] text-[var(--ink-2)]" dir="rtl">
            السلام عليكم
          </div>
        </div>
      </div>

      <Stepper currentStep={step} totalSteps={3} />

      <div className="mt-6 flex-1 space-y-5">
        {step === 1 ? (
          <>
            <div>
              <h1 className="text-[24px] font-semibold text-[var(--ink)]">Choose your area</h1>
              <p className="mt-1 text-[15px] text-[var(--ink-2)]">
                We’ll show nearby services, masjids, and community notices. You can change this anytime.
              </p>
            </div>
            <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              {APP_CONFIG.localities.map((loc) => {
                const active = loc.id === selectedLocalityId;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setLocality(loc.id)}
                    className="flex min-h-14 w-full items-center justify-between px-4 py-3 text-start hover:bg-[var(--page)] cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <IconMapPin size={18} stroke={1.8} className="text-[var(--ink-2)]" />
                      <span>
                        <span className="block text-[15px] font-medium text-[var(--ink)]">{loc.name}</span>
                        <span className="block text-[12px] text-[var(--ink-2)]">{loc.city}</span>
                      </span>
                    </span>
                    {active ? <IconCheck size={18} stroke={2.2} className="text-[var(--green)]" /> : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div>
              <h1 className="text-[24px] font-semibold text-[var(--ink)]">Prayer time settings</h1>
              <p className="mt-1 text-[15px] text-[var(--ink-2)]">
                Times are calculated on your device so they work offline. Default is Karachi method, Hanafi Asr.
              </p>
            </div>
            <Card className="space-y-4 p-4">
              <div>
                <label htmlFor="onb-method" className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]">
                  Calculation method
                </label>
                <select
                  id="onb-method"
                  value={prayerMethod}
                  onChange={(e) => setPrayerSettings({ prayerMethod: e.target.value as PrayerMethodId })}
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px] text-[var(--ink)]"
                >
                  {PRAYER_METHOD_OPTIONS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="mb-1.5 block text-[14px] font-medium text-[var(--ink)]">Asr school</span>
                <SegmentedControl<AsrSchoolId>
                  options={[
                    { value: "Hanafi", label: "Hanafi" },
                    { value: "Shafi", label: "Shafi’i / Standard" },
                  ]}
                  value={asrSchool}
                  onChange={(v) => setPrayerSettings({ asrSchool: v })}
                />
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-[var(--mint)] p-3 text-[13px] text-[var(--mint-ink)]">
                <IconBuildingMosque size={18} stroke={1.8} className="mt-0.5 shrink-0" />
                <span>You can pick your local masjid later to see its exact jamaat timings.</span>
              </div>
            </Card>
          </>
        ) : null}

        {step === 3 ? (
          <>
            <div>
              <h1 className="text-[24px] font-semibold text-[var(--ink)]">Stay gently informed</h1>
              <p className="mt-1 text-[15px] text-[var(--ink-2)]">
                No noisy alerts or pop-ups. Only what you choose below.
              </p>
            </div>
            <Card className="space-y-4 p-4">
              <Switch
                label="Prayer reminders"
                description="Gentle reminder before daily prayers"
                checked={prayerAlerts}
                onChange={setPrayerAlerts}
              />
              <Switch
                label="Janaza notices near me"
                description="Sober notices within your chosen radius"
                checked={janazaAlerts}
                onChange={setJanazaAlerts}
              />
              <div className="flex items-start gap-2.5 rounded-xl bg-[var(--page)] p-3 text-[13px] text-[var(--ink-2)]">
                <IconBell size={18} stroke={1.8} className="mt-0.5 shrink-0" />
                <span>
                  Background reminders when the app is closed arrive with the installed app (Capacitor build).
                </span>
              </div>
            </Card>
          </>
        ) : null}
      </div>

      <div className="mt-8 flex gap-3 pb-safe">
        {step > 1 ? (
          <Button variant="secondary" onClick={() => setStep(step - 1)} className="px-5">
            Back
          </Button>
        ) : null}
        {step < 3 ? (
          <Button fullWidth size="lg" onClick={() => setStep(step + 1)}>
            Next
          </Button>
        ) : (
          <Button fullWidth size="lg" onClick={finish}>
            Enter Taawun
          </Button>
        )}
      </div>
    </div>
  );
}
