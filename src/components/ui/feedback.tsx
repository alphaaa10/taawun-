"use client";

import React, { useState } from "react";
import {
  IconAlertTriangle,
  IconBrandWhatsapp,
  IconCheck,
  IconDirections,
  IconPhone,
  IconRefresh,
  IconShieldCheck,
  IconStarFilled,
} from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { buildWhatsappUrl, sanitizePhoneForTel } from "@/lib/format";
import { buildDirectionsUrl } from "@/lib/geo";
import { Button } from "./primitives";

export type BadgeVariant = "verified" | "open" | "closed" | "closes_soon" | "urgent" | "neutral" | "demo";

const VERIFICATION_COPY = {
  business: "A verified business was reviewed by a moderator.",
  masjid: "A verified masjid was confirmed by a moderator.",
  campaign: "A verified campaign is run by a verified masjid.",
  volunteer: "A verified volunteer was approved by a masjid admin.",
} as const;

export function Badge({
  variant,
  children,
  className,
}: {
  variant: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    verified: "bg-[var(--green-tint)] text-[var(--green-dark)]",
    open: "bg-[var(--mint)] text-[var(--mint-ink)]",
    closed: "bg-[var(--page)] text-[var(--ink-2)] border border-[var(--border)]",
    closes_soon: "bg-[var(--urgent-bg)] text-[var(--urgent-ink)]",
    urgent: "bg-[var(--urgent-bg)] text-[var(--urgent-ink)]",
    neutral: "bg-[var(--page)] text-[var(--ink)] border border-[var(--border)]",
    demo: "bg-[var(--cream)] text-[var(--cream-ink)] border border-[var(--border)]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium whitespace-nowrap",
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function VerifiedBadge({
  kind,
  verifiedAt,
  label = "Verified",
}: {
  kind: keyof typeof VERIFICATION_COPY;
  verifiedAt?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const dateText = verifiedAt
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
        new Date(verifiedAt),
      )
    : undefined;

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label={`${label}: ${VERIFICATION_COPY[kind]}`}
        className="inline-flex items-center gap-1 rounded-full bg-[var(--green-tint)] px-2 py-0.5 text-[12px] font-medium text-[var(--green-dark)] cursor-pointer hover:opacity-90"
      >
        <IconShieldCheck size={13} stroke={2} aria-hidden="true" />
        <span>{label}</span>
      </button>
      {open ? (
        <span
          role="tooltip"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
          }}
          className="absolute start-0 top-full z-40 mt-1.5 w-60 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-start text-[12px] leading-snug text-[var(--ink)]"
        >
          <span className="flex items-center gap-1.5 font-semibold text-[var(--green-dark)]">
            <IconCheck size={14} stroke={2.2} />
            {label}
          </span>
          <span className="mt-1 block text-[var(--ink-2)]">{VERIFICATION_COPY[kind]}</span>
          {dateText ? (
            <span className="mt-1 block text-[var(--ink-2)]">Verified on {dateText}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}

export function Rating({ value, count, size = 14 }: { value: number; count: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] text-[var(--ink)]">
      <IconStarFilled size={size} className="text-[var(--champagne)]" aria-hidden="true" />
      <span className="font-medium">{count > 0 ? value.toFixed(1) : "New"}</span>
      {count > 0 ? <span className="text-[var(--ink-2)]">({count})</span> : null}
    </span>
  );
}

export function CallButton({
  phone,
  label = "Call",
  variant = "primary",
  className,
  onClick,
}: {
  phone: string;
  label?: string;
  variant?: "primary" | "secondary";
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a
      href={`tel:${sanitizePhoneForTel(phone)}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[14px] font-medium transition-transform duration-150 ease-out active:scale-[0.98]",
        variant === "primary"
          ? "bg-[var(--indigo)] text-white hover:bg-[var(--indigo-hover)]"
          : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--page)]",
        className,
      )}
    >
      <IconPhone size={18} stroke={1.8} aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function WhatsAppButton({
  phone,
  message,
  label = "WhatsApp",
  className,
}: {
  phone: string;
  message?: string;
  label?: string;
  className?: string;
}) {
  return (
    <a
      href={buildWhatsappUrl(phone, message)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px] font-medium text-[var(--ink)] transition-transform duration-150 ease-out active:scale-[0.98] hover:bg-[var(--page)]",
        className,
      )}
    >
      <IconBrandWhatsapp size={18} stroke={1.8} className="text-[var(--green)]" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}

export function DirectionsButton({
  lat,
  lng,
  label,
  buttonLabel = "Directions",
  className,
}: {
  lat: number;
  lng: number;
  label?: string;
  buttonLabel?: string;
  className?: string;
}) {
  return (
    <a
      href={buildDirectionsUrl(lat, lng, label)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[14px] font-medium text-[var(--ink)] transition-transform duration-150 ease-out active:scale-[0.98] hover:bg-[var(--page)]",
        className,
      )}
    >
      <IconDirections size={18} stroke={1.8} aria-hidden="true" />
      <span>{buttonLabel}</span>
    </a>
  );
}

// Static skeleton placeholder (NO shimmer per design system rules)
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-xl bg-[var(--grid)]/80", className)} />;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
      {icon ? (
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--page)] text-[var(--ink-2)]">
          {icon}
        </div>
      ) : null}
      <p className="text-[16px] font-medium text-[var(--ink)]">{title}</p>
      {description ? <p className="mt-1 text-[14px] text-[var(--ink-2)]">{description}</p> : null}
      {actionLabel && onAction ? (
        <div className="mt-4">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ErrorState({
  message = "Something didn’t load. Tap to try again.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-[var(--danger)]/20 bg-[var(--danger-bg)] p-5 text-center"
    >
      <IconAlertTriangle size={24} stroke={1.8} className="mx-auto text-[var(--danger)]" />
      <p className="mt-2 text-[15px] font-medium text-[var(--ink)]">{message}</p>
      {onRetry ? (
        <div className="mt-3">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <IconRefresh size={16} stroke={1.8} />
            Tap to try again
          </Button>
        </div>
      ) : null}
    </div>
  );
}
