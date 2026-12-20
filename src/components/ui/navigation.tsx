"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { IconArrowLeft, IconSearch, IconX } from "@tabler/icons-react";
import { cn } from "@/lib/cn";
import { IconButton } from "./primitives";

export function TopBar({
  title,
  subtitle,
  backHref,
  onBack,
  right,
  className,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const handleBack = () => {
    if (onBack) onBack();
    else if (backHref) router.push(backHref);
    else router.back();
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/95 px-2 backdrop-blur-sm pt-safe",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        {backHref || onBack ? (
          <IconButton label="Back" onClick={handleBack}>
            <IconArrowLeft size={22} stroke={1.8} />
          </IconButton>
        ) : (
          <div className="w-2" />
        )}
        <div className="min-w-0">
          <h1 className="truncate text-[17px] font-semibold text-[var(--ink)]">{title}</h1>
          {subtitle ? <p className="truncate text-[12px] text-[var(--ink-2)]">{subtitle}</p> : null}
        </div>
      </div>
      {right ? <div className="flex shrink-0 items-center gap-0.5 pe-1">{right}</div> : null}
    </header>
  );
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onTap,
  placeholder = "Search plumber, tutor, biryani…",
  readOnly = false,
  autoFocus = false,
  className,
}: {
  value?: string;
  onChange?: (v: string) => void;
  onSubmit?: () => void;
  onTap?: () => void;
  placeholder?: string;
  readOnly?: boolean;
  autoFocus?: boolean;
  className?: string;
}) {
  if (readOnly && onTap) {
    return (
      <button
        type="button"
        onClick={onTap}
        className={cn(
          "flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-start text-[15px] text-[var(--ink-2)] transition-transform duration-150 active:scale-[0.99] cursor-pointer",
          className,
        )}
      >
        <IconSearch size={20} stroke={1.8} className="shrink-0 text-[var(--ink-2)]" aria-hidden="true" />
        <span className="truncate">{placeholder}</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={cn(
        "flex min-h-12 w-full items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3",
        className,
      )}
    >
      <IconSearch size={20} stroke={1.8} className="shrink-0 text-[var(--ink-2)]" aria-hidden="true" />
      <input
        type="search"
        value={value ?? ""}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={placeholder}
        className="w-full min-w-0 bg-transparent text-[15px] text-[var(--ink)] placeholder:text-[var(--ink-2)] focus:outline-none"
      />
      {value && onChange ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink-2)] hover:bg-[var(--page)] cursor-pointer"
        >
          <IconX size={16} stroke={1.8} />
        </button>
      ) : null}
    </form>
  );
}
