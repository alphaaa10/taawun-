"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useUiStore } from "@/store/ui-store";
import { SplashIntro } from "./SplashIntro";
import { BottomTabBar } from "./BottomTabBar";
import { OfflineBanner } from "./OfflineBanner";
import { ToastViewport } from "@/components/ui/overlays";
import { AuthSheet } from "./AuthSheet";
import { DevControlsDrawer } from "./DevControlsDrawer";

const SESSION_SPLASH_KEY = "taawun_session_splash_shown";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hasCompletedSplash = useUiStore((s) => s.hasCompletedSplash);
  const hasCompletedOnboarding = useUiStore((s) => s.hasCompletedOnboarding);
  const setHasCompletedSplash = useUiStore((s) => s.setHasCompletedSplash);

  const [splashMode, setSplashMode] = useState<"none" | "full" | "fade">("none");

  useEffect(() => {
    // Only show splash on cold launch at root (never block deep links / automated tests)
    if (pathname !== "/") return;

    const timer = setTimeout(() => {
      const skipForAutomation =
        new URLSearchParams(window.location.search).get("skipSplash") === "1";
      if (skipForAutomation) {
        setHasCompletedSplash(true);
        return;
      }

      const replayRequested =
        new URLSearchParams(window.location.search).get("splash") === "1";

      if (!replayRequested && window.sessionStorage.getItem(SESSION_SPLASH_KEY) === "1") {
        return;
      }

      window.sessionStorage.setItem(SESSION_SPLASH_KEY, "1");

      let completedBefore = hasCompletedSplash;
      if (!replayRequested) {
        try {
          const raw = window.localStorage.getItem("taawun_ui_v1");
          if (raw) {
            const parsed = JSON.parse(raw) as { state?: { hasCompletedSplash?: boolean } };
            if (parsed.state?.hasCompletedSplash) completedBefore = true;
          }
        } catch {
          // ignore storage errors
        }
      } else {
        completedBefore = false;
      }

      setSplashMode(completedBefore ? "fade" : "full");
    }, 0);

    const onReplay = () => {
      window.sessionStorage.setItem(SESSION_SPLASH_KEY, "1");
      setSplashMode("full");
    };
    window.addEventListener("taawun:replay-splash", onReplay);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("taawun:replay-splash", onReplay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSplashFinish = () => {
    const wasFirstEver = !hasCompletedSplash;
    setSplashMode("none");
    setHasCompletedSplash(true);
    if (wasFirstEver && !hasCompletedOnboarding) {
      router.replace("/onboarding");
    }
  };

  return (
    <div className="app-bg min-h-dvh w-full">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-[var(--page)]/40 sm:border-x sm:border-[var(--border)]">
        <OfflineBanner />
        <main className="flex-1 min-w-0">{children}</main>
        <BottomTabBar />
        <ToastViewport />
        <AuthSheet />
        <DevControlsDrawer />
      </div>
      {splashMode !== "none" ? (
        <SplashIntro mode={splashMode} onFinish={handleSplashFinish} />
      ) : null}
    </div>
  );
}
