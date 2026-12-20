"use client";

import React, { useState } from "react";
import { IconCheck, IconCurrentLocation, IconMapPin } from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import { useUiStore } from "@/store/ui-store";
import { BottomSheet } from "@/components/ui/overlays";
import { Button } from "@/components/ui/primitives";

export function LocationSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const selectedLocalityId = useUiStore((s) => s.selectedLocalityId);
  const setLocality = useUiStore((s) => s.setLocality);
  const setCustomCoords = useUiStore((s) => s.setCustomCoords);
  const pushToast = useUiStore((s) => s.pushToast);
  const [locating, setLocating] = useState(false);

  const handleUseGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      pushToast("Location isn’t available on this browser. Please pick an area below.", "info");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        pushToast("Using your current location", "success");
        onClose();
      },
      () => {
        setLocating(false);
        pushToast("Could not get location. Please pick an area from the list.", "info");
      },
      { timeout: 8000 },
    );
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Choose your area">
      <div className="space-y-4">
        <Button variant="secondary" fullWidth onClick={handleUseGps} disabled={locating}>
          <IconCurrentLocation size={18} stroke={1.8} />
          {locating ? "Finding location…" : "Use my current location"}
        </Button>

        <div className="space-y-2">
          <p className="text-[13px] font-medium text-[var(--ink-2)]">
            {APP_CONFIG.defaultCity}, {APP_CONFIG.defaultState}
          </p>
          <div className="divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            {APP_CONFIG.localities.map((loc) => {
              const selected = loc.id === selectedLocalityId;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    setLocality(loc.id);
                    pushToast(`Showing results near ${loc.name}`, "info");
                    onClose();
                  }}
                  className="flex min-h-13 w-full items-center justify-between gap-3 px-4 py-3 text-start hover:bg-[var(--page)] cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <IconMapPin size={18} stroke={1.8} className="text-[var(--ink-2)]" />
                    <div>
                      <div className="text-[15px] font-medium text-[var(--ink)]">{loc.name}</div>
                      <div className="text-[12px] text-[var(--ink-2)]">
                        {loc.city}{loc.pincode ? ` · ${loc.pincode}` : ""}
                      </div>
                    </div>
                  </div>
                  {selected ? <IconCheck size={18} stroke={2.2} className="text-[var(--green)]" /> : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
