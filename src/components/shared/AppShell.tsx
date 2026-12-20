"use client";

import React, { startTransition, useEffect, useState } from "react";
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
  // Defer mounting the app underneath "/" while the intro launches so Home loads
  // quietly in the background without ever blocking or lagging the intro animation.
  const [mountChildren, setMountChildren] = useState(pathname !== "/");
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    let bgTimer = 0;

    const decide = () => {
      if (pathname !== "/") {
        setSplashState("done");
        setMountChildren(true);
        return;
      }

      const sp = new URLSearchParams(window.location.search);
      if (sp.get("skipSplash") === "1") {
        setHasCompletedSplash(true);
        setSplashState("done");
        setMountChildren(true);
        return;
      }

      const replayRequested = sp.get("splash") === "1";
      if (!replayRequested && window.sessionStorage.getItem(SESSION_SPLASH_KEY) === "1") {
        setSplashState("done");
        setMountChildren(true);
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

      // 1. Start the intro immediately with an unblocked main thread
      setRunId((n) => n + 1);
      setSplashState(completedBefore ? "fade" : "full");

      // 2. Mount and load the real app in the background as a low-priority transition
      bgTimer = window.setTimeout(() => {
        startTransition(() => {
          setMountChildren(true);
        });
      }, 250);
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
      window.clearTimeout(bgTimer);
      window.removeEventListener("taawun:replay-splash", onReplay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSplashFinish = () => {
    const wasFirstEver = !hasCompletedSplash;
    setMountChildren(true);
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
      <div
        aria-hidden={showSplash || showCover}
        className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-[var(--page)]/40 sm:border-x sm:border-[var(--border)]"
      >
        <OfflineBanner />
        <main className="flex-1 min-w-0">{mountChildren ? children : null}</main>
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
