"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { APP_CONFIG } from "@/config/app";
import { PRAYER_METHOD_OPTIONS } from "@/lib/prayer";
import type { AsrSchoolId, PrayerMethodId } from "@/domain/types";
import { useDeleteAccount, useSession } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Chip, SegmentedControl } from "@/components/ui/primitives";
import { Dialog } from "@/components/ui/overlays";

export default function SettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const deleteAccount = useDeleteAccount();

  const selectedLocalityId = useUiStore((s) => s.selectedLocalityId);
  const setLocality = useUiStore((s) => s.setLocality);
  const prayerMethod = useUiStore((s) => s.prayerMethod);
  const asrSchool = useUiStore((s) => s.asrSchool);
  const hijriOffset = useUiStore((s) => s.hijriOffset);
  const prayerAdjustments = useUiStore((s) => s.prayerAdjustments);
  const setPrayerSettings = useUiStore((s) => s.setPrayerSettings);
  const pushToast = useUiStore((s) => s.pushToast);

  const [delOpen, setDelOpen] = useState(false);

  return (
    <div className="pb-24">
      <TopBar title="Settings" backHref="/me" />

      <div className="space-y-4 p-4">
        <Card className="space-y-3 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Default area</h2>
          <select
            aria-label="Default locality"
            value={selectedLocalityId}
            onChange={(e) => {
              setLocality(e.target.value);
              pushToast("Default area updated", "success");
            }}
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[15px]"
          >
            {APP_CONFIG.localities.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} — {l.city}
              </option>
            ))}
          </select>
        </Card>

        <Card className="space-y-4 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Prayer calculation</h2>
          <select
            aria-label="Prayer method"
            value={prayerMethod}
            onChange={(e) => setPrayerSettings({ prayerMethod: e.target.value as PrayerMethodId })}
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
          >
            {PRAYER_METHOD_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>

          <SegmentedControl<AsrSchoolId>
            options={[
              { value: "Hanafi", label: "Hanafi" },
              { value: "Shafi", label: "Shafi’i" },
            ]}
            value={asrSchool}
            onChange={(v) => setPrayerSettings({ asrSchool: v })}
          />

          <div>
            <p className="mb-2 text-[14px] font-medium text-[var(--ink)]">
              Hijri moon-sighting adjustment ({hijriOffset > 0 ? `+${hijriOffset}` : hijriOffset} days)
            </p>
            <div className="flex gap-2">
              {[-2, -1, 0, 1, 2].map((d) => (
                <Chip key={d} selected={hijriOffset === d} onClick={() => setPrayerSettings({ hijriOffset: d })}>
                  {d > 0 ? `+${d}` : d}
                </Chip>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <p className="text-[13px] font-medium text-[var(--ink-2)]">Fine-tune per prayer (minutes)</p>
            <div className="grid grid-cols-5 gap-1.5">
              {(["fajr", "dhuhr", "asr", "maghrib", "isha"] as const).map((p) => (
                <label key={p} className="text-center text-[11px] text-[var(--ink-2)]">
                  <span className="capitalize">{p}</span>
                  <input
                    type="number"
                    min={-15}
                    max={15}
                    value={prayerAdjustments[p]}
                    onChange={(e) =>
                      setPrayerSettings({
                        prayerAdjustments: {
                          ...prayerAdjustments,
                          [p]: Math.max(-15, Math.min(15, Number(e.target.value) || 0)),
                        },
                      })
                    }
                    className="mt-1 min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--page)] text-center text-[13px] text-[var(--ink)]"
                  />
                </label>
              ))}
            </div>
          </div>
        </Card>

        <Card className="space-y-3 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Language</h2>
          <div className="grid grid-cols-2 gap-2">
            {APP_CONFIG.supportedLanguages.map((lang) => (
              <div
                key={lang.code}
                className={`rounded-xl border p-3 text-[14px] ${lang.enabled ? "border-[var(--indigo)] bg-[var(--powder)]/35 font-medium text-[var(--ink)]" : "border-[var(--border)] bg-[var(--page)] text-[var(--ink-2)]"}`}
              >
                <div>{lang.nativeLabel}</div>
                <div className="text-[11px] opacity-80">{lang.enabled ? "Active" : "Coming soon"}</div>
              </div>
            ))}
          </div>
        </Card>

        {session ? (
          <Card className="space-y-2 p-4">
            <h2 className="text-[16px] font-semibold text-[var(--danger)]">Account</h2>
            <p className="text-[13px] text-[var(--ink-2)]">
              Deleting your account removes your listings and private help requests.
            </p>
            <Button variant="danger" fullWidth onClick={() => setDelOpen(true)}>
              Delete my account
            </Button>
          </Card>
        ) : null}
      </div>

      <Dialog open={delOpen} onClose={() => setDelOpen(false)} title="Delete my account?">
        <div className="space-y-4">
          <p className="text-[14px] text-[var(--ink-2)]">
            This permanently deletes your mock session, listings, and help requests on this device.
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDelOpen(false)}>Cancel</Button>
            <Button
              variant="danger"
              fullWidth
              onClick={async () => {
                await deleteAccount.mutateAsync();
                setDelOpen(false);
                pushToast("Account deleted", "info");
                router.replace("/");
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
