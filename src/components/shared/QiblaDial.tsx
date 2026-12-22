"use client";

import React, { useEffect, useRef, useState } from "react";
import { IconCompass, IconExternalLink } from "@tabler/icons-react";
import { computeQiblaBearing, getCardinalDirection } from "@/lib/qibla";
import { Button } from "@/components/ui/primitives";

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  requestPermission?: () => Promise<"granted" | "denied">;
  webkitCompassHeading?: number;
}

export function QiblaDial({ lat, lng, areaName }: { lat: number; lng: number; areaName: string }) {
  const bearing = computeQiblaBearing(lat, lng);
  const cardinal = getCardinalDirection(bearing);

  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<"idle" | "listening" | "unavailable" | "denied">("idle");
  const gotReadingRef = useRef(false);

  const startCompass = async () => {
    gotReadingRef.current = false;
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setSensorStatus("unavailable");
      return;
    }
    const EventCtor = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof EventCtor.requestPermission === "function") {
      try {
        const res = await EventCtor.requestPermission();
        if (res !== "granted") {
          setSensorStatus("denied");
          return;
        }
      } catch {
        setSensorStatus("denied");
        return;
      }
    }
    setSensorStatus("listening");
  };

  useEffect(() => {
    if (sensorStatus !== "listening") return;
    const handler = (event: Event) => {
      const e = event as DeviceOrientationEventiOS;
      if (typeof e.webkitCompassHeading === "number") {
        gotReadingRef.current = true;
        setHeading(e.webkitCompassHeading);
      } else if (typeof e.alpha === "number") {
        gotReadingRef.current = true;
        setHeading((360 - e.alpha) % 360);
      }
    };
    window.addEventListener("deviceorientationabsolute", handler, true);
    window.addEventListener("deviceorientation", handler, true);

    // On laptops/desktops or browsers without a magnetometer, fail gracefully after 2 s
    const timeout = window.setTimeout(() => {
      if (!gotReadingRef.current) {
        setSensorStatus("unavailable");
      }
    }, 2000);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("deviceorientationabsolute", handler, true);
      window.removeEventListener("deviceorientation", handler, true);
    };
  }, [sensorStatus]);

  const arrowRotation = heading !== null ? bearing - heading : bearing;
  const isAligned = heading !== null && Math.abs(((bearing - heading + 540) % 360) - 180) <= 6;

  return (
    <div className="flex flex-col items-center space-y-6 text-center">
      <div>
        <p className="text-[13px] font-medium text-[var(--ink-2)]">Qibla direction from {areaName}</p>
        <p className="mt-1 text-[30px] font-semibold tracking-tight text-[var(--ink)]">
          {bearing}° <span className="text-[18px] font-medium text-[var(--ink-2)]">{cardinal}</span>
        </p>
        <p className="mt-1 text-[14px] text-[var(--ink-2)]">
          {heading !== null
            ? isAligned
              ? "You are facing the Qibla"
              : "Turn gently until the Kaaba marker points straight up"
            : `Face ${bearing}° from north`}
        </p>
      </div>

      {/* Calm geometric compass dial */}
      <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)]">
        <span className="absolute top-3 text-[12px] font-semibold text-[var(--ink-2)]">N</span>
        <span className="absolute end-3 text-[12px] font-medium text-[var(--ink-2)]">E</span>
        <span className="absolute bottom-3 text-[12px] font-medium text-[var(--ink-2)]">S</span>
        <span className="absolute start-3 text-[12px] font-medium text-[var(--ink-2)]">W</span>

        <div className="h-44 w-44 rounded-full border border-[var(--border)] bg-[var(--page)]/60" />

        {/* Rotating needle */}
        <div
          className="absolute inset-0 flex flex-col items-center pt-6 transition-transform duration-200 ease-out"
          style={{ transform: `rotate(${arrowRotation}deg)` }}
          aria-hidden="true"
        >
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white shadow-sm"
            style={{ backgroundColor: isAligned ? "#35603F" : "#2B3A67" }}
          >
            <div className="h-3.5 w-3.5 rounded-[2px] border border-[var(--champagne)] bg-[#1E2A4A]" />
          </div>
          <div
            className="h-20 w-1 rounded-full"
            style={{ backgroundColor: isAligned ? "#35603F" : "#2B3A67" }}
          />
        </div>

        <div className="h-3.5 w-3.5 rounded-full border-2 border-white bg-[var(--champagne)]" />
      </div>

      <div className="w-full max-w-[320px] space-y-3">
        {sensorStatus === "idle" ? (
          <Button fullWidth onClick={startCompass}>
            <IconCompass size={18} stroke={1.8} />
            Enable live compass
          </Button>
        ) : null}
        {sensorStatus === "listening" && heading === null ? (
          <p className="text-[13px] text-[var(--ink-2)]">Checking compass sensor…</p>
        ) : null}
        {sensorStatus === "denied" || sensorStatus === "unavailable" ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--cream)] px-3.5 py-2.5 text-[13px] text-[var(--cream-ink)]">
            No live compass sensor detected on this device/browser (common on laptops). Follow the static arrow above: <strong>face {bearing}° ({cardinal}) from north</strong>.
          </p>
        ) : null}
        <a
          href="https://qiblafinder.withgoogle.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--page)]"
        >
          <IconExternalLink size={16} stroke={1.8} />
          Open Google Qibla Finder (AR)
        </a>
        <p className="text-[12px] text-[var(--ink-2)]">
          Calibration hint: on a phone, move it slowly in a figure 8 away from metal objects.
        </p>
      </div>
    </div>
  );
}
