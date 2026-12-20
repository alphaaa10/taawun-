"use client";

import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { APP_CONFIG } from "@/config/app";
import {
  getMockState,
  getSimulatedOffline,
  getSimulatedSlowNetwork,
  persistMockState,
  resetMockState,
  setSimulatedOffline,
  setSimulatedSlowNetwork,
} from "@/data/mock/store";
import type { UserRole } from "@/domain/types";
import { useSession, useSwitchDemoRole } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { BottomSheet } from "@/components/ui/overlays";
import { Button, Chip, Switch } from "@/components/ui/primitives";

const DEMO_ROLES: Array<{ id: UserRole; label: string }> = [
  { id: "guest", label: "Guest" },
  { id: "user", label: "User" },
  { id: "business_owner", label: "Business owner" },
  { id: "volunteer", label: "Volunteer" },
  { id: "masjid_admin", label: "Masjid admin" },
  { id: "moderator", label: "Moderator" },
];

export function DevControlsDrawer() {
  const open = useUiStore((s) => s.devDrawerOpen);
  const setOpen = useUiStore((s) => s.setDevDrawerOpen);
  const localityId = useUiStore((s) => s.selectedLocalityId);
  const setLocality = useUiStore((s) => s.setLocality);
  const pushToast = useUiStore((s) => s.pushToast);

  const { data: session } = useSession();
  const switchRole = useSwitchDemoRole();
  const qc = useQueryClient();

  const [autoApprove, setAutoApprove] = useState(false);
  const [simOffline, setSimOfflineState] = useState(false);
  const [simSlow, setSimSlowState] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("dev") === "1") {
      setOpen(true);
    }
  }, [setOpen]);

  useEffect(() => {
    if (!open || process.env.NODE_ENV === "production") return;
    const t = setTimeout(() => {
      setAutoApprove(getMockState().autoApproveSubmissions);
      setSimOfflineState(getSimulatedOffline());
      setSimSlowState(getSimulatedSlowNetwork());
      setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }, 0);
    return () => clearTimeout(t);
  }, [open]);

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  const activeRole: UserRole = session?.role ?? "guest";

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Demo controls (dev only)">
      <div className="space-y-5">
        <div>
          <h3 className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Switch role</h3>
          <div className="flex flex-wrap gap-2">
            {DEMO_ROLES.map((r) => (
              <Chip
                key={r.id}
                selected={activeRole === r.id}
                onClick={async () => {
                  await switchRole.mutateAsync(r.id);
                  pushToast(`Role switched to ${r.label}`, "info");
                }}
              >
                {r.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-[14px] font-semibold text-[var(--ink)]">Location switcher</h3>
          <div className="flex flex-wrap gap-2">
            {APP_CONFIG.localities.map((loc) => (
              <Chip
                key={loc.id}
                selected={localityId === loc.id}
                onClick={() => {
                  setLocality(loc.id);
                  qc.invalidateQueries();
                  pushToast(`Location set to ${loc.name}`, "info");
                }}
              >
                {loc.name}
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-3 border-t border-[var(--border)] pt-3">
          <Switch
            label="Auto-approve submissions"
            description="New businesses, claims, and volunteers become live immediately"
            checked={autoApprove}
            onChange={(val) => {
              const db = getMockState();
              db.autoApproveSubmissions = val;
              persistMockState();
              setAutoApprove(val);
            }}
          />
          <Switch
            label="Simulate offline"
            description="Show the quiet offline banner"
            checked={simOffline}
            onChange={(val) => {
              setSimulatedOffline(val);
              setSimOfflineState(val);
            }}
          />
          <Switch
            label="Simulate slow network"
            description="Adds 1.2–2.0 s latency to mock requests"
            checked={simSlow}
            onChange={(val) => {
              setSimulatedSlowNetwork(val);
              setSimSlowState(val);
            }}
          />
        </div>

        <div className="space-y-2 border-t border-[var(--border)] pt-3">
          {reducedMotion ? (
            <p className="rounded-xl bg-[var(--cream)] p-2.5 text-[12px] text-[var(--cream-ink)]">
              Reduced motion is ON in your OS/browser settings, so the intro shows the static finished dome for 600 ms.
            </p>
          ) : null}
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              window.sessionStorage.removeItem("taawun_session_splash_shown");
              setOpen(false);
              window.dispatchEvent(new CustomEvent("taawun:replay-splash"));
            }}
          >
            Replay intro animation
          </Button>
          <Button
            variant="danger"
            fullWidth
            onClick={() => {
              resetMockState();
              qc.invalidateQueries();
              pushToast("Mock database reset to fresh demo seed", "success");
              setOpen(false);
            }}
          >
            Reset demo data
          </Button>
          <p className="mt-2 text-center text-[12px] text-[var(--ink-2)]">
            Stripped automatically from production builds. Tip: append ?fail=1 to test error states.
          </p>
        </div>
      </div>
    </BottomSheet>
  );
}
