"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBuildingMosque,
  IconCompass,
  IconHeartHandshake,
  IconHome,
  IconUser,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

const HIDDEN_PREFIXES = [
  "/onboarding",
  "/business/new",
  "/charity/need-help",
  "/charity/volunteer",
  "/charity/zakat",
  "/charity/give",
  "/masjid/qibla",
  "/masjid/claim",
  "/auth",
];

function shouldHideTabBar(pathname: string): boolean {
  if (HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return true;
  if (pathname.endsWith("/edit")) return true;
  return false;
}

export function BottomTabBar() {
  const pathname = usePathname();
  const t = useTranslations("nav");

  if (shouldHideTabBar(pathname)) return null;

  const tabs = [
    { href: "/", label: t("home"), icon: IconHome, match: (p: string) => p === "/" },
    {
      href: "/explore",
      label: t("explore"),
      icon: IconCompass,
      match: (p: string) => p.startsWith("/explore") || p.startsWith("/business"),
    },
    {
      href: "/charity",
      label: t("charity"),
      icon: IconHeartHandshake,
      match: (p: string) => p.startsWith("/charity"),
    },
    {
      href: "/masjid",
      label: t("masjid"),
      icon: IconBuildingMosque,
      match: (p: string) => p.startsWith("/masjid"),
    },
    {
      href: "/me",
      label: t("me"),
      icon: IconUser,
      match: (p: string) => p.startsWith("/me") || p.startsWith("/admin"),
    },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 start-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm pb-safe"
    >
      <div className="grid grid-cols-5">
        {tabs.map((tab) => {
          const active = tab.match(pathname);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150",
                active ? "text-[var(--indigo)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]",
              )}
            >
              <Icon size={23} stroke={active ? 2 : 1.7} aria-hidden="true" />
              <span>{tab.label}</span>
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[var(--green)]"
                />
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
