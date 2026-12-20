"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { APP_CONFIG, getLocalityById, type LocalityOption } from "@/config/app";
import type { AsrSchoolId, PrayerAdjustments, PrayerMethodId } from "@/domain/types";

export interface ToastItem {
  id: string;
  message: string;
  tone: "info" | "success" | "danger";
}

interface UiState {
  hasCompletedSplash: boolean;
  hasCompletedOnboarding: boolean;
  selectedLocalityId: string;
  customCoords: { lat: number; lng: number } | null;
  prayerMethod: PrayerMethodId;
  asrSchool: AsrSchoolId;
  hijriOffset: number;
  prayerAdjustments: PrayerAdjustments;
  primaryMasjidId: string;
  recentSearches: string[];
  toasts: ToastItem[];
  devDrawerOpen: boolean;
  authSheetOpen: boolean;
  pendingAuthAction: (() => void) | null;

  setHasCompletedSplash: (v: boolean) => void;
  setHasCompletedOnboarding: (v: boolean) => void;
  setLocality: (localityId: string) => void;
  setCustomCoords: (coords: { lat: number; lng: number } | null) => void;
  setPrayerSettings: (patch: {
    prayerMethod?: PrayerMethodId;
    asrSchool?: AsrSchoolId;
    hijriOffset?: number;
    prayerAdjustments?: PrayerAdjustments;
  }) => void;
  setPrimaryMasjidId: (id: string) => void;
  addRecentSearch: (q: string) => void;
  clearRecentSearches: () => void;
  pushToast: (message: string, tone?: ToastItem["tone"]) => void;
  dismissToast: (id: string) => void;
  setDevDrawerOpen: (v: boolean) => void;
  setAuthSheetOpen: (v: boolean, onSuccess?: (() => void) | null) => void;
  consumePendingAuthAction: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      hasCompletedSplash: false,
      hasCompletedOnboarding: false,
      selectedLocalityId: APP_CONFIG.defaultLocalityId,
      customCoords: null,
      prayerMethod: "Karachi",
      asrSchool: "Hanafi",
      hijriOffset: 0,
      prayerAdjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
      primaryMasjidId: "masjid-001",
      recentSearches: ["Plumber", "Biryani", "Quran teacher"],
      toasts: [],
      devDrawerOpen: false,
      authSheetOpen: false,
      pendingAuthAction: null,

      setHasCompletedSplash: (v) => set({ hasCompletedSplash: v }),
      setHasCompletedOnboarding: (v) => set({ hasCompletedOnboarding: v }),
      setLocality: (localityId) => set({ selectedLocalityId: localityId, customCoords: null }),
      setCustomCoords: (coords) => set({ customCoords: coords }),
      setPrayerSettings: (patch) =>
        set((state) => ({
          prayerMethod: patch.prayerMethod ?? state.prayerMethod,
          asrSchool: patch.asrSchool ?? state.asrSchool,
          hijriOffset:
            patch.hijriOffset !== undefined
              ? Math.max(-2, Math.min(2, patch.hijriOffset))
              : state.hijriOffset,
          prayerAdjustments: patch.prayerAdjustments ?? state.prayerAdjustments,
        })),
      setPrimaryMasjidId: (id) => set({ primaryMasjidId: id }),
      addRecentSearch: (q) => {
        const clean = q.trim();
        if (!clean) return;
        const next = [clean, ...get().recentSearches.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
        set({ recentSearches: next });
      },
      clearRecentSearches: () => set({ recentSearches: [] }),
      pushToast: (message, tone = "info") => {
        const id = `toast-${Date.now()}-${Math.random()}`;
        set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
        if (typeof window !== "undefined") {
          setTimeout(() => {
            get().dismissToast(id);
          }, 3500);
        }
      },
      dismissToast: (id) =>
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
      setDevDrawerOpen: (v) => set({ devDrawerOpen: v }),
      setAuthSheetOpen: (v, onSuccess) =>
        set({
          authSheetOpen: v,
          pendingAuthAction: v ? (onSuccess ?? null) : null,
        }),
      consumePendingAuthAction: () => {
        const fn = get().pendingAuthAction;
        set({ pendingAuthAction: null });
        if (fn) fn();
      },
    }),
    {
      name: "taawun_ui_v1",
      partialize: (state) => ({
        hasCompletedSplash: state.hasCompletedSplash,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        selectedLocalityId: state.selectedLocalityId,
        customCoords: state.customCoords,
        prayerMethod: state.prayerMethod,
        asrSchool: state.asrSchool,
        hijriOffset: state.hijriOffset,
        prayerAdjustments: state.prayerAdjustments,
        primaryMasjidId: state.primaryMasjidId,
        recentSearches: state.recentSearches,
      }),
    },
  ),
);

export function useActiveLocation(): { locality: LocalityOption; lat: number; lng: number } {
  const localityId = useUiStore((s) => s.selectedLocalityId);
  const customCoords = useUiStore((s) => s.customCoords);
  const locality = getLocalityById(localityId);
  return {
    locality,
    lat: customCoords?.lat ?? locality.lat,
    lng: customCoords?.lng ?? locality.lng,
  };
}
