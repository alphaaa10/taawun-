"use client";

import React, { useState } from "react";
import { APP_CONFIG } from "@/config/app";
import { useNotifications, useSession } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { Button, Card, Chip, Switch } from "@/components/ui/primitives";

export default function NotificationsPage() {
  const { data: session } = useSession();
  const { data: feed } = useNotifications(session?.userId);
  const pushToast = useUiStore((s) => s.pushToast);

  const [prayers, setPrayers] = useState<Record<string, { enabled: boolean; mins: number }>>({
    fajr: { enabled: true, mins: 10 },
    dhuhr: { enabled: false, mins: 10 },
    asr: { enabled: false, mins: 10 },
    maghrib: { enabled: true, mins: 5 },
    isha: { enabled: false, mins: 10 },
  });
  const [janazaOn, setJanazaOn] = useState(true);
  const [radiusKm, setRadiusKm] = useState<number>(10);
  const [masjidAnn, setMasjidAnn] = useState(true);
  const [campUpdates, setCampUpdates] = useState(true);

  const testLocalNotification = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      pushToast("Local notifications are not supported in this browser.", "info");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      new Notification("Taawun — Assalamu alaikum", {
        body: "Sample prayer reminder (Phase 1 local browser demo).",
      });
      pushToast("Demo notification sent!", "success");
    } else {
      pushToast("Notification permission was not granted.", "info");
    }
  };

  return (
    <div className="pb-24">
      <TopBar title="Notifications" backHref="/me" />
      <div className="space-y-4 p-4">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--cream)] p-3.5 text-[13px] text-[var(--cream-ink)]">
          Reminders when the app is closed need the installed app; reliable scheduling arrives with the Capacitor build. You can test a local browser notification below.
        </div>

        {(feed?.length ?? 0) > 0 ? (
          <Card className="divide-y divide-[var(--border)] overflow-hidden">
            {feed!.map((n) => (
              <div key={n.id} className="p-3.5">
                <div className="text-[14px] font-semibold text-[var(--ink)]">{n.title}</div>
                <div className="mt-0.5 text-[13px] text-[var(--ink-2)]">{n.body}</div>
              </div>
            ))}
          </Card>
        ) : null}

        <Card className="space-y-3 p-4">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Prayer reminders</h2>
          {Object.entries(prayers).map(([key, cfg]) => (
            <div key={key} className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <Switch
                  label={key.charAt(0).toUpperCase() + key.slice(1)}
                  checked={cfg.enabled}
                  onChange={(enabled) =>
                    setPrayers((prev) => ({ ...prev, [key]: { ...cfg, enabled } }))
                  }
                />
              </div>
              {cfg.enabled ? (
                <select
                  aria-label={`${key} minutes before`}
                  value={cfg.mins}
                  onChange={(e) =>
                    setPrayers((prev) => ({ ...prev, [key]: { ...cfg, mins: Number(e.target.value) } }))
                  }
                  className="min-h-9 rounded-lg border border-[var(--border-strong)] bg-[var(--page)] px-2 text-[12px]"
                >
                  {[5, 10, 15, 30].map((m) => (
                    <option key={m} value={m}>{m}m before</option>
                  ))}
                </select>
              ) : null}
            </div>
          ))}
        </Card>

        <Card className="space-y-3 p-4">
          <Switch label="Janaza notices near me" checked={janazaOn} onChange={setJanazaOn} />
          {janazaOn ? (
            <div className="flex gap-2">
              {APP_CONFIG.janazaRadiiKm.map((r) => (
                <Chip key={r} selected={radiusKm === r} onClick={() => setRadiusKm(r)}>
                  {r} km
                </Chip>
              ))}
            </div>
          ) : null}
          <Switch label="Followed masjid announcements" checked={masjidAnn} onChange={setMasjidAnn} />
          <Switch label="Followed campaign updates" checked={campUpdates} onChange={setCampUpdates} />
        </Card>

        <Button variant="secondary" fullWidth onClick={testLocalNotification}>
          Send local test notification
        </Button>
      </div>
    </div>
  );
}
