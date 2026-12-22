"use client";

import React, { useEffect, useState } from "react";
import { IconExternalLink, IconMapPin } from "@tabler/icons-react";
import { getSimulatedOffline } from "@/data/mock/store";
import { DirectionsButton } from "@/components/ui/feedback";

export function LocationCard({
  lat,
  lng,
  addressText,
  landmark,
  placeName,
  googleMapsUrl,
  height = 210,
}: {
  lat: number;
  lng: number;
  addressText: string;
  landmark?: string;
  placeName?: string;
  googleMapsUrl?: string;
  height?: number;
}) {
  const embedKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY;
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => {
      setOffline(
        (typeof navigator !== "undefined" && !navigator.onLine) ||
          getSimulatedOffline(),
      );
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

  const query = encodeURIComponent(
    placeName ? `${placeName}, ${addressText}` : `${lat},${lng}`,
  );
  const embedSrc =
    embedKey && !offline
      ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(embedKey)}&q=${query}&zoom=15`
      : null;

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5 text-[14px] text-[var(--ink-2)]">
        <IconMapPin size={18} stroke={1.8} className="mt-0.5 shrink-0 text-[var(--indigo)]" />
        <div className="min-w-0">
          <p className="text-[var(--ink)]">{addressText}</p>
          {landmark ? <p className="text-[13px]">{landmark}</p> : null}
        </div>
      </div>

      {embedSrc ? (
        <div
          className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--page)]"
          style={{ height }}
        >
          <iframe
            title={placeName ? `Map of ${placeName}` : "Location map"}
            src={embedSrc}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <DirectionsButton
          lat={lat}
          lng={lng}
          label={placeName ?? addressText}
          buttonLabel="Open in Google Maps"
          className="flex-1"
        />
        {googleMapsUrl ? (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px] font-medium text-[var(--indigo)] hover:bg-[var(--page)]"
          >
            <IconExternalLink size={16} stroke={1.8} />
            <span>Google Profile</span>
          </a>
        ) : null}
      </div>
    </div>
  );
}
