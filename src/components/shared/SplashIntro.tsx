"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

const POINTS = [
  { id: "P0", x: 50, y: 110, ox: -56, oy: 42 },
  { id: "P1", x: 56.7, y: 85, ox: -68, oy: -28 },
  { id: "P2", x: 75, y: 66.7, ox: -48, oy: -62 },
  { id: "P3", x: 100, y: 60, ox: 12, oy: -70 },
  { id: "P4", x: 125, y: 66.7, ox: 58, oy: -50 },
  { id: "P5", x: 143.3, y: 85, ox: 66, oy: 8 },
  { id: "P6", x: 150, y: 110, ox: 52, oy: 52 },
  { id: "P7", x: 100, y: 44, ox: -22, oy: -66 },
  { id: "P8", x: 100, y: 88, ox: 28, oy: 36 },
  { id: "P9", x: 75, y: 92, ox: -54, oy: 18 },
  { id: "P10", x: 125, y: 92, ox: 60, oy: 26 },
  { id: "P11", x: 75, y: 110, ox: -34, oy: 62 },
  { id: "P12", x: 100, y: 110, ox: 4, oy: 68 },
  { id: "P13", x: 125, y: 110, ox: 40, oy: 58 },
] as const;

const pt = (id: string) => POINTS.find((p) => p.id === id)!;

const OUTLINE_PATHS = [
  "M50,110 L56.7,85",
  "M56.7,85 L75,66.7",
  "M75,66.7 L100,60",
  "M100,60 L125,66.7",
  "M125,66.7 L143.3,85",
  "M143.3,85 L150,110",
  "M100,60 L100,44",
  "M50,110 L75,110 L100,110 L125,110 L150,110",
];

const INNER_EDGES: Array<[string, string]> = [
  ["P1", "P9"],
  ["P2", "P9"],
  ["P9", "P8"],
  ["P3", "P8"],
  ["P4", "P8"],
  ["P4", "P10"],
  ["P5", "P10"],
  ["P10", "P8"],
  ["P9", "P11"],
  ["P8", "P12"],
  ["P10", "P13"],
  ["P9", "P12"],
  ["P10", "P12"],
];

export function SplashIntro({
  mode = "full",
  onFinish,
}: {
  mode?: "full" | "fade";
  onFinish: () => void;
}) {
  const [exiting, setExiting] = useState(false);
  const [started, setStarted] = useState(false);
  const [reduced] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );
  const exitingRef = useRef(false);

  const finish = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    setTimeout(onFinish, 220);
  }, [onFinish]);

  // Wait for two animation frames (after hydration/paint) before starting
  // the animation clock so the intro always plays cleanly from 0.0s.
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    let fallbackTimer = 0;
    let cancelled = false;

    const begin = () => {
      if (cancelled) return;
      setStarted(true);
    };

    fallbackTimer = window.setTimeout(begin, 350);
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        window.clearTimeout(fallbackTimer);
        begin();
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, []);

  // Only start the auto-finish countdown once the animation actually begins
  useEffect(() => {
    if (!started) return;
    const duration = reduced ? 600 : mode === "fade" ? 1200 : 5200;
    const timer = setTimeout(finish, duration);
    return () => clearTimeout(timer);
  }, [started, mode, reduced, finish]);

  const isStatic = reduced || mode === "fade";
  const playState = started ? "running" : "paused";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Skip intro"
      onClick={finish}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "Escape") finish();
      }}
      className="app-bg fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 cursor-pointer select-none transition-opacity duration-200 ease-out"
      style={{ opacity: exiting ? 0 : 1 }}
    >
      <div className="flex flex-col items-center">
        <svg
          viewBox="0 20 200 110"
          className="w-[240px] max-w-[75vw]"
          style={{ overflow: "visible" }}
          aria-hidden="true"
        >
          {/* Dome fill polygon (3.3s fade in) */}
          <polygon
            points="50,110 56.7,85 75,66.7 100,60 125,66.7 143.3,85 150,110"
            fill="#35603F"
            className={isStatic ? undefined : "splash-fade"}
            style={
              isStatic
                ? { opacity: 1 }
                : { animationDelay: "3.3s", animationDuration: "0.9s", animationPlayState: playState }
            }
          />
          <rect
            x="46"
            y="110"
            width="108"
            height="7"
            rx="3"
            fill="#25452E"
            className={isStatic ? undefined : "splash-fade"}
            style={
              isStatic
                ? { opacity: 1 }
                : { animationDelay: "3.3s", animationDuration: "0.9s", animationPlayState: playState }
            }
          />

          {/* Outline lines (1.9s staggered) */}
          <g stroke="#35603F" strokeWidth="1.6" strokeLinecap="round" fill="none">
            {OUTLINE_PATHS.map((d, i) => (
              <path
                key={d}
                d={d}
                pathLength={1}
                className={isStatic ? undefined : "splash-line"}
                style={
                  isStatic
                    ? { opacity: 1 }
                    : { animationDelay: `${(1.9 + i * 0.08).toFixed(2)}s`, animationPlayState: playState }
                }
              />
            ))}
          </g>

          {/* Inner lines */}
          <g stroke="#A9CDB0" strokeWidth="1.1" strokeLinecap="round" fill="none">
            {INNER_EDGES.map(([a, b], i) => {
              const p1 = pt(a);
              const p2 = pt(b);
              return (
                <path
                  key={`${a}-${b}`}
                  d={`M${p1.x},${p1.y} L${p2.x},${p2.y}`}
                  pathLength={1}
                  className={isStatic ? undefined : "splash-line"}
                  style={
                    isStatic
                      ? { opacity: 0.85 }
                      : { animationDelay: `${(2.35 + i * 0.08).toFixed(2)}s`, animationPlayState: playState }
                  }
                />
              );
            })}
          </g>

          {/* 14 scattered points settling into place (0–1.0s stagger, 1.4s settle) */}
          <g>
            {POINTS.map((p, i) => (
              <circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={3.2}
                fill="#35603F"
                stroke="#FFFFFF"
                strokeWidth={1.2}
                className={isStatic ? undefined : "splash-point"}
                style={
                  isStatic
                    ? { opacity: 1 }
                    : ({
                        "--ox": `${p.ox}px`,
                        "--oy": `${p.oy}px`,
                        animationDelay: `${(i * 0.08).toFixed(2)}s`,
                        animationPlayState: playState,
                      } as React.CSSProperties)
                }
              />
            ))}
          </g>

          {/* Champagne crescent (4.0s) */}
          <g
            className={isStatic ? undefined : "splash-fade"}
            style={
              isStatic
                ? { opacity: 1 }
                : { animationDelay: "4.0s", animationDuration: "0.5s", animationPlayState: playState }
            }
          >
            <circle cx="100" cy="33" r="6" fill="#D8B982" />
            <circle cx="102.5" cy="32" r="5" fill="#F6F6FC" />
          </g>
        </svg>

        {/* Wordmark rising at 4.2s */}
        <div
          className={`mt-5 text-center ${isStatic ? "" : "splash-wordmark"}`}
          style={isStatic ? { opacity: 1 } : { animationDelay: "4.2s", animationPlayState: playState }}
        >
          <div className="text-[30px] font-medium tracking-[1px] text-[var(--ink)]">
            Taawun
          </div>
          <div
            className="font-arabic mt-1 text-[15px] text-[var(--ink-2)]"
            dir="rtl"
          >
            السلام عليكم
          </div>
        </div>
      </div>

      <span className="sr-only">Tap anywhere to skip</span>
      {!isStatic ? (
        <span className="fixed bottom-10 text-[12px] text-[var(--ink-2)]">
          Tap anywhere to skip
        </span>
      ) : null}
    </div>
  );
}
