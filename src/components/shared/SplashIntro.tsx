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

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function progress(elapsedSec: number, startSec: number, durationSec: number): number {
  return easeOutCubic(clamp01((elapsedSec - startSec) / durationSec));
}

export function SplashIntro({
  mode = "full",
  onFinish,
}: {
  mode?: "full" | "fade";
  onFinish: () => void;
}) {
  const [exiting, setExiting] = useState(false);
  const [reduced] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false,
  );

  const exitingRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const pointRefs = useRef<Array<SVGCircleElement | null>>([]);
  const outlineRefs = useRef<Array<SVGPathElement | null>>([]);
  const innerRefs = useRef<Array<SVGPathElement | null>>([]);
  const domeRef = useRef<SVGPolygonElement | null>(null);
  const baseRef = useRef<SVGRectElement | null>(null);
  const crescentRef = useRef<SVGGElement | null>(null);
  const wordmarkRef = useRef<HTMLDivElement | null>(null);

  const finish = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    setTimeout(() => onFinishRef.current(), 220);
  }, []);

  const isStatic = reduced || mode === "fade";

  // Direct requestAnimationFrame timeline driving SVG attributes (no CSS keyframe quirks,
  // zero React re-renders per frame, guaranteed start from exact 0.00s).
  useEffect(() => {
    if (isStatic) {
      const timer = setTimeout(finish, reduced ? 600 : 1200);
      return () => clearTimeout(timer);
    }

    let raf = 0;
    let startTime: number | null = null;
    const totalSec = 5.2;

    const applyFrame = (t: number) => {
      // 1. 14 scattered points (0.0s..0.85s stagger, 1.4s settle)
      // Give every dot a gentle initial presence so frame 0 is never blank.
      POINTS.forEach((p, i) => {
        const el = pointRefs.current[i];
        if (!el) return;
        const delay = i * 0.06;
        const prog = progress(t, delay, 1.4);
        const cx = p.x + p.ox * (1 - prog);
        const cy = p.y + p.oy * (1 - prog);
        const r = 2.0 + 1.2 * prog;
        const opacity = 0.25 + 0.75 * prog;
        el.setAttribute("cx", cx.toFixed(2));
        el.setAttribute("cy", cy.toFixed(2));
        el.setAttribute("r", r.toFixed(2));
        el.style.opacity = opacity.toFixed(3);
      });

      // 2. Outline lines draw themselves (1.9s staggered, 0.6s each)
      OUTLINE_PATHS.forEach((_d, i) => {
        const el = outlineRefs.current[i];
        if (!el) return;
        const delay = 1.9 + i * 0.08;
        const prog = progress(t, delay, 0.6);
        el.setAttribute("stroke-dashoffset", (1 - prog).toFixed(4));
        el.style.opacity = prog > 0 ? "1" : "0";
      });

      // 3. Inner lattice lines draw (2.35s staggered, 0.6s each)
      INNER_EDGES.forEach((_e, i) => {
        const el = innerRefs.current[i];
        if (!el) return;
        const delay = 2.35 + i * 0.06;
        const prog = progress(t, delay, 0.6);
        el.setAttribute("stroke-dashoffset", (1 - prog).toFixed(4));
        el.style.opacity = (prog > 0 ? 0.85 : 0).toFixed(3);
      });

      // 4. Dome fill + base bar fade in (3.3s, 0.9s)
      const domeProg = progress(t, 3.3, 0.9);
      if (domeRef.current) domeRef.current.style.opacity = domeProg.toFixed(3);
      if (baseRef.current) baseRef.current.style.opacity = domeProg.toFixed(3);

      // 5. Champagne crescent fades in (4.0s, 0.5s)
      const cresProg = progress(t, 4.0, 0.5);
      if (crescentRef.current) crescentRef.current.style.opacity = cresProg.toFixed(3);

      // 6. Wordmark rises in (4.2s, 0.6s)
      const wmProg = progress(t, 4.2, 0.6);
      if (wordmarkRef.current) {
        wordmarkRef.current.style.opacity = wmProg.toFixed(3);
        wordmarkRef.current.style.transform = `translateY(${((1 - wmProg) * 12).toFixed(2)}px)`;
      }
    };

    // Paint frame 0 immediately so dots start from scattered positions
    applyFrame(0);

    const tick = (now: number) => {
      if (exitingRef.current) return;
      if (startTime === null) startTime = now;
      const elapsedSec = (now - startTime) / 1000;
      applyFrame(elapsedSec);
      if (elapsedSec >= totalSec) {
        finish();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [isStatic, reduced, finish]);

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
            ref={domeRef}
            points="50,110 56.7,85 75,66.7 100,60 125,66.7 143.3,85 150,110"
            fill="#35603F"
            style={{ opacity: isStatic ? 1 : 0 }}
          />
          <rect
            ref={baseRef}
            x="46"
            y="110"
            width="108"
            height="7"
            rx="3"
            fill="#25452E"
            style={{ opacity: isStatic ? 1 : 0 }}
          />

          {/* Outline lines (1.9s staggered) */}
          <g stroke="#35603F" strokeWidth="1.6" strokeLinecap="round" fill="none">
            {OUTLINE_PATHS.map((d, i) => (
              <path
                key={d}
                ref={(el) => {
                  outlineRefs.current[i] = el;
                }}
                d={d}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={isStatic ? 0 : 1}
                style={{ opacity: isStatic ? 1 : 0 }}
              />
            ))}
          </g>

          {/* Inner lattice lines (2.35s staggered) */}
          <g stroke="#A9CDB0" strokeWidth="1.1" strokeLinecap="round" fill="none">
            {INNER_EDGES.map(([a, b], i) => {
              const p1 = pt(a);
              const p2 = pt(b);
              return (
                <path
                  key={`${a}-${b}`}
                  ref={(el) => {
                    innerRefs.current[i] = el;
                  }}
                  d={`M${p1.x},${p1.y} L${p2.x},${p2.y}`}
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={isStatic ? 0 : 1}
                  style={{ opacity: isStatic ? 0.85 : 0 }}
                />
              );
            })}
          </g>

          {/* 14 scattered points settling into place (0–1.0s stagger, 1.4s settle) */}
          <g>
            {POINTS.map((p, i) => (
              <circle
                key={p.id}
                ref={(el) => {
                  pointRefs.current[i] = el;
                }}
                cx={isStatic ? p.x : p.x + p.ox}
                cy={isStatic ? p.y : p.y + p.oy}
                r={isStatic ? 3.2 : 2.0}
                fill="#35603F"
                stroke="#FFFFFF"
                strokeWidth={1.2}
                style={{ opacity: isStatic ? 1 : 0.25 }}
              />
            ))}
          </g>

          {/* Champagne crescent (4.0s) */}
          <g ref={crescentRef} style={{ opacity: isStatic ? 1 : 0 }}>
            <circle cx="100" cy="33" r="6" fill="#D8B982" />
            <circle cx="102.5" cy="32" r="5" fill="#F6F6FC" />
          </g>
        </svg>

        {/* Wordmark rising at 4.2s */}
        <div
          ref={wordmarkRef}
          className="mt-5 text-center"
          style={{
            opacity: isStatic ? 1 : 0,
            transform: isStatic ? "translateY(0px)" : "translateY(12px)",
          }}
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
