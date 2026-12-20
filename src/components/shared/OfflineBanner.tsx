"use client";

import React, { useEffect, useState } from "react";
import { IconWifiOff } from "@tabler/icons-react";
import { getSimulatedOffline } from "@/data/mock/store";

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => {
      const browserOffline = typeof navigator !== "undefined" ? !navigator.onLine : false;
      setOffline(browserOffline || getSimulatedOffline());
    };
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    window.addEventListener("taawun:offline-change", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
      window.removeEventListener("taawun:offline-change", sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-[var(--border)] bg-[var(--cream)] px-4 py-2 text-[13px] font-medium text-[var(--cream-ink)]"
    >
      <IconWifiOff size={16} stroke={1.8} aria-hidden="true" />
      <span>You’re offline. Showing what we saved.</span>
    </div>
  );
}
