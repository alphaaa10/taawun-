"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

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
  const reduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const exitingRef = useRef(false);

  const finish = useCallback(() => {
    if (exitingRef.current) return;
    exitingRef.current = true;
    setExiting(true);
    setTimeout(onFinish, 200);
  }, [onFinish]);

  useEffect(() => {
    const duration = reduced ? 600 : mode === "fade" ? 1200 : 5100;
    const timer = setTimeout(finish, duration);
    return () => clearTimeout(timer);
  }, [mode, reduced, finish]);

  const isStatic = Boolean(reduced) || mode === "fade";

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label="Skip intro"
      onClick={finish}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " " || e.key === "Escape") finish();
      }}
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: 0.2 }}
      className="app-bg fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 cursor-pointer select-none"
    >
      <div className="flex flex-col items-center">
        <svg
          viewBox="0 20 200 110"
          className="w-[240px] max-w-[75vw]"
          style={{ overflow: "visible" }}
          aria-hidden="true"
        >
          {/* Dome fill polygon (3.3s fade in) */}
          <motion.polygon
            points="50,110 56.7,85 75,66.7 100,60 125,66.7 143.3,85 150,110"
            fill="#35603F"
            initial={{ opacity: isStatic ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={
              isStatic ? { duration: mode === "fade" && !reduced ? 0.5 : 0 } : { delay: 3.3, duration: 0.9, ease: "easeOut" }
            }
          />
          <motion.rect
            x="46"
            y="110"
            width="108"
            height="7"
            rx="3"
            fill="#25452E"
            initial={{ opacity: isStatic ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={
              isStatic ? { duration: mode === "fade" && !reduced ? 0.5 : 0 } : { delay: 3.3, duration: 0.9, ease: "easeOut" }
            }
          />

          {/* Outline lines (1.9s staggered) */}
          <g stroke="#35603F" strokeWidth="1.6" strokeLinecap="round" fill="none">
            {OUTLINE_PATHS.map((d, i) => (
              <motion.path
                key={d}
                d={d}
                pathLength={1}
                initial={isStatic ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.2 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={
                  isStatic
                    ? { duration: 0 }
                    : { delay: 1.9 + i * 0.08, duration: 0.6, ease: "easeOut" }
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
                <motion.path
                  key={`${a}-${b}`}
                  d={`M${p1.x},${p1.y} L${p2.x},${p2.y}`}
                  pathLength={1}
                  initial={isStatic ? { pathLength: 1, opacity: 0.85 } : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.85 }}
                  transition={
                    isStatic
                      ? { duration: 0 }
                      : { delay: 2.35 + i * 0.08, duration: 0.6, ease: "easeOut" }
                  }
                />
              );
            })}
          </g>

          {/* 14 scattered points settling into place (0–1.0s stagger) */}
          <g>
            {POINTS.map((p, i) => (
              <motion.circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={3.2}
                fill="#35603F"
                stroke="#FFFFFF"
                strokeWidth={1.2}
                initial={
                  isStatic
                    ? { opacity: 1, x: 0, y: 0, scale: 1 }
                    : { opacity: 0, x: p.ox, y: p.oy, scale: 0.4 }
                }
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                transition={
                  isStatic
                    ? { duration: 0 }
                    : {
                        delay: i * 0.08,
                        duration: 1.4,
                        ease: [0.22, 1, 0.36, 1],
                      }
                }
              />
            ))}
          </g>

          {/* Champagne crescent (4.0s) */}
          <motion.g
            initial={{ opacity: isStatic ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={isStatic ? { duration: 0 } : { delay: 4.0, duration: 0.5, ease: "easeOut" }}
          >
            <circle cx="100" cy="33" r="6" fill="#D8B982" />
            <circle cx="102.5" cy="32" r="5" fill="#F6F6FC" />
          </motion.g>
        </svg>

        {/* Wordmark rising at 4.2s */}
        <motion.div
          className="mt-5 text-center"
          initial={isStatic ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={isStatic ? { duration: 0 } : { delay: 4.2, duration: 0.6, ease: "easeOut" }}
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
        </motion.div>
      </div>

      <span className="sr-only">Tap anywhere to skip</span>
      {!isStatic ? (
        <span className="fixed bottom-10 text-[12px] text-[var(--ink-2)]">
          Tap anywhere to skip
        </span>
      ) : null}
    </motion.div>
  );
}
