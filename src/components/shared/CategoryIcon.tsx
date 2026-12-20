"use client";

import React from "react";
import {
  IconBook2,
  IconBriefcase,
  IconBuildingStore,
  IconCar,
  IconCategory,
  IconStethoscope,
  IconTools,
  IconToolsKitchen2,
  IconUserCheck,
} from "@tabler/icons-react";

export function CategoryIcon({ name, size = 22 }: { name: string; size?: number }) {
  switch (name) {
    case "tools":
      return <IconTools size={size} stroke={1.7} aria-hidden="true" />;
    case "tools-kitchen-2":
      return <IconToolsKitchen2 size={size} stroke={1.7} aria-hidden="true" />;
    case "stethoscope":
      return <IconStethoscope size={size} stroke={1.7} aria-hidden="true" />;
    case "book-2":
      return <IconBook2 size={size} stroke={1.7} aria-hidden="true" />;
    case "building-store":
      return <IconBuildingStore size={size} stroke={1.7} aria-hidden="true" />;
    case "briefcase":
      return <IconBriefcase size={size} stroke={1.7} aria-hidden="true" />;
    case "car":
      return <IconCar size={size} stroke={1.7} aria-hidden="true" />;
    case "user-check":
      return <IconUserCheck size={size} stroke={1.7} aria-hidden="true" />;
    default:
      return <IconCategory size={size} stroke={1.7} aria-hidden="true" />;
  }
}
