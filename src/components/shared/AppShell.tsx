"use client";

import React, { startTransition, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useUiStore } from "@/store/ui-store";
import { SplashIntro } from "./SplashIntro";
import { BottomTabBar } from "./BottomTabBar";
import { OfflineBanner } from "./OfflineBanner";
import { ToastViewport } from "@/components/ui/overlays";

const AuthSheet = dynamic(
  () => import("./AuthSheet").then((m) => ({ default: m.AuthSheet })),
  { ssr: false },
);

function NoopDevDrawer() {
  return null;
}

const DevControlsDrawer =
  process.env.NODE_ENV !== "production"
    ? dynamic(
        () => import("./DevControlsDrawer").then((m) => ({ default: m.DevControlsDrawer })),
        { ssr: false },
      )
    : NoopDevDrawer;

const SESSION_SPLASH_KEY = "taawun_session_splash_shown";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hasCompletedSplash = useUiStore((s) => s.hasCompletedSplash);
  const hasCompletedOnboarding = useUiStore((s) => s.hasCompletedOnboarding);
  const setHasCompletedSplash = useUiStore((s) => s.setHasCompletedSplash);
  const authSheetOpen = useUiStore((s) => s.authSheetOpen);
  const devDrawerOpen = useUiStore((s) => s.devDrawerOpen);
  const setDevDrawerOpen = useUiStore((s) => s.setDevDrawerOpen);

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
    let idleId: number | null = null;
    let decideRaf = 0;

    const scheduleBackgroundMount = (delayMs: number) => {
      bgTimer = window.setTimeout(() => {
        if ("requestIdleCallback" in window) {
          idleId = window.requestIdleCallback(
            () => {
              startTransition(() => setMountChildren(true));
            },
            { timeout: 800 },
          );
        } else {
          startTransition(() => setMountChildren(true));
        }
      }, delayMs);
    };

    const decide = () => {
      if (process.env.NODE_ENV !== "production") {
        const spDev = new URLSearchParams(window.location.search);
        if (spDev.get("dev") === "1") {
          setDevDrawerOpen(true);
        }
      }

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

      const nextMode = completedBefore ? "fade" : "full";
      setRunId((n) => n + 1);
      setSplashState(nextMode);

      // Load Home quietly in the background after the intro is well underway
      scheduleBackgroundMount(nextMode === "full" ? 1200 : 150);
    };

    decideRaf = window.requestAnimationFrame(decide);

    const onReplay = () => {
      window.sessionStorage.setItem(SESSION_SPLASH_KEY, "1");
      setRunId((n) => n + 1);
      setSplashState("full");
    };
    window.addEventListener("taawun:replay-splash", onReplay);

    return () => {
      window.cancelAnimationFrame(decideRaf);
      window.clearTimeout(bgTimer);
      if (idleId !== null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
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
        {authSheetOpen ? <AuthSheet /> : null}
        {devDrawerOpen ? <DevControlsDrawer /> : null}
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
