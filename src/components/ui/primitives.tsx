"use client";

import React from "react";
import { cn } from "@/lib/cn";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "subtle";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", fullWidth = false, type = "button", ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-transform duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none cursor-pointer";
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary: "bg-[var(--indigo)] text-white hover:bg-[var(--indigo-hover)]",
      secondary:
        "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-strong)] hover:bg-[var(--page)]",
      subtle: "bg-[var(--green-tint)] text-[var(--green-dark)] hover:opacity-90",
      ghost: "bg-transparent text-[var(--ink)] hover:bg-[var(--grid)]/60",
      danger: "bg-[var(--danger-bg)] text-[var(--danger)] border border-[var(--danger)]/20 hover:opacity-90",
    };
    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "min-h-11 px-3 text-[14px]",
      md: "min-h-11 px-4 text-[15px]",
      lg: "min-h-12 px-5 text-[16px]",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(base, variants[variant], sizes[size], fullWidth && "w-full", className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
}

export function IconButton({ label, active, className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 ease-out active:scale-[0.98] cursor-pointer",
        active
          ? "bg-[var(--indigo)]/10 text-[var(--indigo)]"
          : "bg-transparent text-[var(--ink)] hover:bg-[var(--grid)]/60",
        className,
      )}
      {...props}
    />
  );
}

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  tone?: "default" | "powder" | "mint" | "blush" | "cream";
}

export function Chip({ selected, tone = "default", className, type = "button", ...props }: ChipProps) {
  const toneClass = selected
    ? "bg-[var(--indigo)] text-white border-[var(--indigo)]"
    : tone === "powder"
      ? "bg-[var(--powder)] text-[var(--ink)] border-transparent"
      : tone === "mint"
        ? "bg-[var(--mint)] text-[var(--mint-ink)] border-transparent"
        : tone === "blush"
          ? "bg-[var(--blush)] text-[var(--blush-ink)] border-transparent"
          : tone === "cream"
            ? "bg-[var(--cream)] text-[var(--cream-ink)] border-transparent"
            : "bg-[var(--surface)] text-[var(--ink)] border-[var(--border-strong)]";
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-transform duration-150 ease-out active:scale-[0.98] cursor-pointer whitespace-nowrap",
        toneClass,
        className,
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--surface)]",
        className,
      )}
      {...props}
    />
  );
}

export function Tile({
  tint = "powder",
  className,
  children,
}: {
  tint?: "powder" | "mint" | "blush" | "cream" | "green";
  className?: string;
  children: React.ReactNode;
}) {
  const tintMap = {
    powder: "bg-[var(--powder)] text-[var(--indigo)]",
    mint: "bg-[var(--mint)] text-[var(--mint-ink)]",
    blush: "bg-[var(--blush)] text-[var(--blush-ink)]",
    cream: "bg-[var(--cream)] text-[var(--cream-ink)]",
    green: "bg-[var(--green-tint)] text-[var(--green-dark)]",
  };
  return (
    <div
      className={cn(
        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
        tintMap[tint],
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Avatar({
  name,
  src,
  tint = "powder",
  size = "md",
  className,
}: {
  name: string;
  src?: string;
  tint?: "powder" | "mint" | "blush" | "cream" | "green";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase()
      : (words[0] ?? "T").slice(0, 2).toUpperCase();
  const sizes = {
    sm: "h-9 w-9 text-[12px]",
    md: "h-12 w-12 text-[15px]",
    lg: "h-16 w-16 text-[20px]",
  };
  const tintMap = {
    powder: "bg-[var(--powder)] text-[var(--indigo)]",
    mint: "bg-[var(--mint)] text-[var(--mint-ink)]",
    blush: "bg-[var(--blush)] text-[var(--blush-ink)]",
    cream: "bg-[var(--cream)] text-[var(--cream-ink)]",
    green: "bg-[var(--green-tint)] text-[var(--green-dark)]",
  };

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        loading="lazy"
        className={cn("shrink-0 rounded-xl object-cover border border-[var(--border)]", sizes[size], className)}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl font-semibold",
        sizes[size],
        tintMap[tint],
        className,
      )}
    >
      {initials}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={cn("flex min-h-11 items-center justify-between gap-3 cursor-pointer", disabled && "opacity-50")}>
      <div className="min-w-0">
        <div className="text-[15px] font-medium text-[var(--ink)]">{label}</div>
        {description ? <div className="text-[13px] text-[var(--ink-2)]">{description}</div> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 cursor-pointer",
          checked ? "bg-[var(--green)] border-[var(--green)]" : "bg-[var(--grid)] border-[var(--border-strong)]",
        )}
      >
        <span
          className={cn(
            "inline-block h-5 w-5 rounded-full bg-white transition-transform duration-150",
            checked ? "translate-x-6" : "translate-x-0.5",
          )}
        />
      </button>
    </label>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "flex w-full rounded-xl border border-[var(--border)] bg-[var(--page)] p-1",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-10 flex-1 rounded-lg px-2 text-[14px] font-medium transition-colors duration-150 cursor-pointer",
              active
                ? "bg-[var(--surface)] text-[var(--ink)] border border-[var(--border)]"
                : "text-[var(--ink-2)] hover:text-[var(--ink)]",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Stepper({ currentStep, totalSteps, label }: { currentStep: number; totalSteps: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, (currentStep / totalSteps) * 100));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[13px] text-[var(--ink-2)]">
        <span>{label ?? `Step ${currentStep} of ${totalSteps}`}</span>
        <span className="font-medium text-[var(--ink)]">{currentStep}/{totalSteps}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--grid)]">
        <div
          className="h-full rounded-full bg-[var(--indigo)] transition-all duration-200 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export { Skeleton } from "./feedback";
