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

  // Start veiled on "/" so Home never flashes before the splash decision runs
  const [splashState, setSplashState] = useState<"checking" | "full" | "fade" | "done">(
    pathname === "/" ? "checking" : "done",
  );
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const decide = () => {
      if (pathname !== "/") {
        setSplashState("done");
        return;
      }

      const sp = new URLSearchParams(window.location.search);
      if (sp.get("skipSplash") === "1") {
        setHasCompletedSplash(true);
        setSplashState("done");
        return;
      }

      const replayRequested = sp.get("splash") === "1";
      if (!replayRequested && window.sessionStorage.getItem(SESSION_SPLASH_KEY) === "1") {
        setSplashState("done");
        return;
      }

      window.sessionStorage.setItem(SESSION_SPLASH_KEY, "1");

      let completedBefore = false;
      if (!replayRequested) {
        try {
          const raw = window.localStorage.getItem("taawun_ui_v1");
          if (raw) {
            const parsed = JSON.parse(raw) as { state?: { hasCompletedSplash?: boolean } };
            completedBefore = Boolean(parsed.state?.hasCompletedSplash);
          }
        } catch {
          completedBefore = false;
        }
      }

      setRunId((n) => n + 1);
      setSplashState(completedBefore ? "fade" : "full");
    };

    const timer = setTimeout(decide, 0);

    const onReplay = () => {
      window.sessionStorage.setItem(SESSION_SPLASH_KEY, "1");
      setRunId((n) => n + 1);
      setSplashState("full");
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
    setSplashState("done");
    setHasCompletedSplash(true);
    if (wasFirstEver && !hasCompletedOnboarding) {
      router.replace("/onboarding");
    }
  };

  const showCover = splashState === "checking";
  const showSplash = splashState === "full" || splashState === "fade";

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

      {/* Prevents Home flash before splash mounts */}
      {showCover ? (
        <div aria-hidden="true" className="app-bg fixed inset-0 z-[99]" />
      ) : null}

      {showSplash ? (
        <SplashIntro key={runId} mode={splashState} onFinish={handleSplashFinish} />
      ) : null}
    </div>
  );
}
