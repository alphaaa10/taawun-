"use client";

import React, { useEffect, useState } from "react";
import { IconMapPin, IconWifiOff } from "@tabler/icons-react";
import { DirectionsButton } from "@/components/ui/feedback";
import { getSimulatedOffline } from "@/data/mock/store";

export interface MapMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  subtitle?: string;
}

function LeafletMapInner({
  center,
  markers,
  selectedId,
  onSelect,
  draggablePin,
  onPinMove,
  height = 280,
}: {
  center: [number, number];
  markers: MapMarkerItem[];
  selectedId?: string;
  onSelect?: (item: MapMarkerItem) => void;
  draggablePin?: boolean;
  onPinMove?: (lat: number, lng: number) => void;
  height?: number;
}) {
  const [mods, setMods] = useState<{
    rl: typeof import("react-leaflet");
    L: typeof import("leaflet");
  } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      await import("leaflet/dist/leaflet.css");
      const [rl, L] = await Promise.all([import("react-leaflet"), import("leaflet")]);
      if (active) setMods({ rl, L });
    })();
    return () => {
      active = false;
    };
  }, []);

  if (!mods) {
    return (
      <div
        className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--page)] text-[13px] text-[var(--ink-2)]"
        style={{ height }}
      >
        Loading map…
      </div>
    );
  }

  const { MapContainer, TileLayer, Marker, Popup, CircleMarker } = mods.rl;
  const { L } = mods;

  const pinIcon = L.divIcon({
    className: "",
    html: `<div style="width:22px;height:22px;border-radius:999px;background:#2B3A67;border:3px solid #fff;box-shadow:0 2px 6px rgba(30,42,74,0.28);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border)]" style={{ height }}>
      <MapContainer
        center={center}
        zoom={14}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {draggablePin ? (
          <Marker
            position={center}
            draggable
            icon={pinIcon}
            eventHandlers={{
              dragend(e) {
                const latlng = e.target.getLatLng();
                onPinMove?.(latlng.lat, latlng.lng);
              },
            }}
          />
        ) : (
          markers.map((m) => (
            <CircleMarker
              key={m.id}
              center={[m.lat, m.lng]}
              radius={m.id === selectedId ? 11 : 8}
              pathOptions={{
                color: "#FFFFFF",
                weight: 2.5,
                fillColor: m.id === selectedId ? "#35603F" : "#2B3A67",
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: () => onSelect?.(m),
              }}
            >
              <Popup>
                <div className="text-[13px]">
                  <div className="font-semibold text-[#1E2A4A]">{m.title}</div>
                  {m.subtitle ? <div className="text-[#5E6B85]">{m.subtitle}</div> : null}
                </div>
              </Popup>
            </CircleMarker>
          ))
        )}
      </MapContainer>
    </div>
  );
}

export function SafeMapView(props: {
  center: [number, number];
  markers: MapMarkerItem[];
  selectedId?: string;
  onSelect?: (item: MapMarkerItem) => void;
  draggablePin?: boolean;
  onPinMove?: (lat: number, lng: number) => void;
  height?: number;
  fallbackLabel?: string;
}) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => {
      setOffline((typeof navigator !== "undefined" && !navigator.onLine) || getSimulatedOffline());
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

  if (offline) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--page)] p-5 text-center">
        <IconWifiOff size={22} stroke={1.7} className="text-[var(--ink-2)]" />
        <p className="text-[14px] font-medium text-[var(--ink)]">Map unavailable offline</p>
        <p className="text-[12px] text-[var(--ink-2)]">
          {props.fallbackLabel ?? `${props.center[0].toFixed(4)}, ${props.center[1].toFixed(4)}`}
        </p>
        <DirectionsButton lat={props.center[0]} lng={props.center[1]} label={props.fallbackLabel} />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <LeafletMapInner {...props} />
      <p className="flex items-center gap-1 px-1 text-[11px] text-[var(--ink-2)]">
        <IconMapPin size={12} stroke={1.6} />
        Map data © OpenStreetMap contributors
      </p>
    </div>
  );
}
