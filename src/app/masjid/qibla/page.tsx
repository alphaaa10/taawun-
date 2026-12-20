"use client";

import React from "react";
import { useActiveLocation } from "@/store/ui-store";
import { TopBar } from "@/components/ui/navigation";
import { QiblaDial } from "@/components/shared/QiblaDial";

export default function QiblaPage() {
  const { locality, lat, lng } = useActiveLocation();

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar title="Qibla compass" backHref="/masjid" />
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
        <QiblaDial lat={lat} lng={lng} areaName={locality.name} />
      </div>
    </div>
  );
}
