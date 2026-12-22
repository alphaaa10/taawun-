"use client";

import React, { useEffect, useState } from "react";
import { IconCurrentLocation, IconMapPin, IconSearch, IconWifiOff } from "@tabler/icons-react";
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
  const [mapInstance, setMapInstance] = useState<import("leaflet").Map | null>(null);
  const [locating, setLocating] = useState(false);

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

  useEffect(() => {
    if (mapInstance) {
      mapInstance.flyTo(center, Math.max(mapInstance.getZoom(), 15), { duration: 0.6 });
    }
  }, [center, mapInstance]);

  useEffect(() => {
    if (!mapInstance || !draggablePin) return;
    const handler = (e: import("leaflet").LeafletMouseEvent) => {
      onPinMove?.(e.latlng.lat, e.latlng.lng);
    };
    mapInstance.on("click", handler);
    return () => {
      mapInstance.off("click", handler);
    };
  }, [mapInstance, draggablePin, onPinMove]);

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
    html: `<div style="width:24px;height:24px;border-radius:999px;background:#2B3A67;border:3px solid #fff;box-shadow:0 3px 10px rgba(30,42,74,0.32);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });

  const handleLocateMe = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        mapInstance?.flyTo([nextLat, nextLng], 16, { duration: 0.6 });
        if (draggablePin) {
          onPinMove?.(nextLat, nextLng);
        }
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[var(--border)]" style={{ height }}>
      <MapContainer
        center={center}
        zoom={14}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
        ref={setMapInstance}
      >
        {/* High-clarity CARTO Voyager Retina tiles — modern, calm aesthetic matching Taawun */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          maxZoom={19}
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

      {/* One-tap Locate Me GPS button */}
      <button
        type="button"
        onClick={handleLocateMe}
        disabled={locating}
        aria-label="Center map on my location"
        title="Use my current location"
        className="absolute bottom-3 end-3 z-[400] inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--indigo)] shadow-sm hover:bg-[var(--page)] cursor-pointer"
      >
        <IconCurrentLocation size={18} stroke={1.9} />
      </button>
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
  enableAddressSearch?: boolean;
}) {
  const [offline, setOffline] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);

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

  const handleSearch = async () => {
    const q = searchText.trim();
    if (!q) return;
    setSearching(true);
    setSearchNote(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`,
      );
      const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      const first = data[0];
      if (first) {
        props.onPinMove?.(Number(first.lat), Number(first.lon));
        setSearchNote(`Pinned near: ${first.display_name.split(",").slice(0, 2).join(", ")}`);
      } else {
        setSearchNote("Place not found. Try adding the area or city name, or tap the map.");
      }
    } catch {
      setSearchNote("Search unavailable right now. Drag or tap the map directly.");
    } finally {
      setSearching(false);
    }
  };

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
    <div className="space-y-2">
      {props.enableAddressSearch && props.draggablePin ? (
        <div className="space-y-1">
          <div className="flex gap-2">
            <div className="flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3">
              <IconSearch size={16} stroke={1.8} className="shrink-0 text-[var(--ink-2)]" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                placeholder="Search street, landmark, or area…"
                className="w-full bg-transparent text-[14px] text-[var(--ink)] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={searching}
              className="min-h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--page)] cursor-pointer"
            >
              {searching ? "…" : "Find"}
            </button>
          </div>
          {searchNote ? <p className="text-[12px] text-[var(--ink-2)]">{searchNote}</p> : null}
        </div>
      ) : null}

      <LeafletMapInner {...props} />

      <p className="flex items-center gap-1 px-1 text-[11px] text-[var(--ink-2)]">
        <IconMapPin size={12} stroke={1.6} />
        {props.draggablePin
          ? "Tap map, drag pin, or press GPS to set exact spot · © CARTO & OSM"
          : "Map data © OpenStreetMap contributors © CARTO"}
      </p>
    </div>
  );
}
