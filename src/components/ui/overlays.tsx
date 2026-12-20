"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@tabler/icons-react";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/lib/cn";
import { IconButton } from "./primitives";

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title ?? "Sheet"}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--ink)]/35"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 34 }}
            className="relative z-10 max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[24px] border border-[var(--border)] bg-[var(--surface)] pb-safe"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
              <div className="mx-auto absolute start-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-[var(--border-strong)]" />
              <h2 className="pt-2 text-[17px] font-semibold text-[var(--ink)]">{title ?? ""}</h2>
              <IconButton label="Close" onClick={onClose} className="mt-1">
                <IconX size={20} stroke={1.8} />
              </IconButton>
            </div>
            <div className="p-4">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[var(--ink)]/35"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-[400px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[18px] font-semibold text-[var(--ink)]">{title}</h2>
              <IconButton label="Close" onClick={onClose}>
                <IconX size={20} stroke={1.8} />
              </IconButton>
            </div>
            <div className="mt-3">{children}</div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-24 start-1/2 z-[60] flex w-full max-w-[440px] -translate-x-1/2 flex-col gap-2 px-4"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className={cn(
              "pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[14px] font-medium",
              t.tone === "success"
                ? "border-[var(--green)]/20 bg-[var(--green-tint)] text-[var(--green-dark)]"
                : t.tone === "danger"
                  ? "border-[var(--danger)]/20 bg-[var(--danger-bg)] text-[var(--danger)]"
                  : "border-[var(--border-strong)] bg-[var(--ink)] text-white",
            )}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss message"
              className="opacity-75 hover:opacity-100 cursor-pointer"
            >
              <IconX size={16} stroke={2} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
