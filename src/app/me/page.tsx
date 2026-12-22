"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  IconBell,
  IconBuildingStore,
  IconChevronRight,
  IconHeart,
  IconFriends,
  IconLogout,
  IconSettings,
  IconShieldCheck,
  IconShieldHeart,
  IconFileText,
} from "@tabler/icons-react";
import { APP_CONFIG } from "@/config/app";
import { getActiveDataSource } from "@/data";
import { useSession, useSignOut, useUpdateProfile } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { Button, Card } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/feedback";
import { AvatarUploader } from "@/components/shared/AvatarUploader";

export default function MePage() {
  const { data: session } = useSession();
  const signOut = useSignOut();
  const updateProfile = useUpdateProfile();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const setDevDrawerOpen = useUiStore((s) => s.setDevDrawerOpen);
  const pushToast = useUiStore((s) => s.pushToast);

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleVersionTap = () => {
    if (process.env.NODE_ENV === "production") return;
    tapCountRef.current += 1;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 800);
    if (tapCountRef.current >= 3) {
      tapCountRef.current = 0;
      setDevDrawerOpen(true);
    }
  };

  const rows = [
    { href: "/me/businesses", label: "My businesses", icon: IconBuildingStore },
    { href: "/me/favorites", label: "Saved", icon: IconHeart },
    { href: "/me/help", label: "My help requests", icon: IconShieldHeart },
    { href: "/me/volunteer", label: "My volunteer tasks", icon: IconFriends },
    { href: "/me/notifications", label: "Notifications", icon: IconBell },
    { href: "/me/settings", label: "Settings", icon: IconSettings },
  ];

  const canModerate =
    session?.role === "moderator" ||
    session?.role === "admin" ||
    session?.role === "super_admin";
  const isSuperAdmin = session?.role === "super_admin";
  const dataSource = getActiveDataSource();

  return (
    <div className="space-y-5 px-4 pb-24 pt-5 pt-safe">
      <header>
        <h1 className="text-[22px] font-semibold tracking-tight text-[var(--ink)]">Me</h1>
      </header>

      {/* Profile card */}
      <Card className="p-4">
        {session ? (
          <div className="space-y-3">
            <AvatarUploader
              name={session.profile.displayName}
              value={session.profile.avatarUrl}
              tint="green"
              label=""
              hint="Tap photo to upload or change your avatar"
              disabled={updateProfile.isPending}
              onChange={async (nextUrl) => {
                try {
                  await updateProfile.mutateAsync({
                    userId: session.userId,
                    patch: { avatarUrl: nextUrl },
                  });
                  pushToast(nextUrl ? "Profile photo updated" : "Profile photo removed", "success");
                } catch {
                  pushToast("Could not update profile photo", "danger");
                }
              }}
            />
            <div className="min-w-0">
              <div className="truncate text-[17px] font-semibold text-[var(--ink)]">
                {session.profile.displayName}
              </div>
              <div className="truncate text-[13px] text-[var(--ink-2)]">
                {session.profile.areaText}
              </div>
              <div className="mt-1 flex gap-1.5">
                <Badge variant="neutral">{session.role.replace("_", " ")}</Badge>
                <Badge variant="demo">Demo</Badge>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div>
              <div className="text-[17px] font-semibold text-[var(--ink)]">Browsing as Guest</div>
              <p className="text-[13px] text-[var(--ink-2)]">
                Sign in to manage listings, save favorites, or submit private help requests.
              </p>
            </div>
            <Button fullWidth onClick={() => setAuthSheetOpen(true)}>
              Sign in
            </Button>
          </div>
        )}
      </Card>

      {/* Menu rows */}
      <Card className="divide-y divide-[var(--border)] overflow-hidden">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <Link
              key={row.href}
              href={row.href}
              className="flex min-h-14 items-center justify-between gap-3 px-4 hover:bg-[var(--page)]"
            >
              <span className="flex items-center gap-3 text-[15px] font-medium text-[var(--ink)]">
                <Icon size={20} stroke={1.7} className="text-[var(--indigo)]" />
                {row.label}
              </span>
              <IconChevronRight size={18} stroke={1.7} className="text-[var(--ink-2)]" />
            </Link>
          );
        })}
      </Card>

      {canModerate ? (
        <Card className="overflow-hidden">
          <Link
            href="/admin"
            className="flex min-h-14 items-center justify-between gap-3 px-4 hover:bg-[var(--page)]"
          >
            <span className="flex items-center gap-3 text-[15px] font-medium text-[var(--green-dark)]">
              <IconShieldCheck size={20} stroke={1.8} className="text-[var(--green)]" />
              {isSuperAdmin ? "Super admin console" : "Moderator queue"}
            </span>
            <IconChevronRight size={18} stroke={1.7} className="text-[var(--ink-2)]" />
          </Link>
        </Card>
      ) : null}

      <Card className="divide-y divide-[var(--border)] overflow-hidden">
        {[
          { href: "/legal/terms", label: "Terms of use" },
          { href: "/legal/privacy", label: "Privacy policy" },
          { href: "/legal/guidelines", label: "Community guidelines" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-12 items-center justify-between gap-3 px-4 text-[14px] text-[var(--ink)] hover:bg-[var(--page)]"
          >
            <span className="flex items-center gap-3">
              <IconFileText size={18} stroke={1.6} className="text-[var(--ink-2)]" />
              {item.label}
            </span>
            <IconChevronRight size={16} stroke={1.7} className="text-[var(--ink-2)]" />
          </Link>
        ))}
      </Card>

      {session ? (
        <Button
          variant="secondary"
          fullWidth
          onClick={async () => {
            await signOut.mutateAsync();
            pushToast("Signed out", "info");
          }}
        >
          <IconLogout size={18} stroke={1.8} />
          Sign out
        </Button>
      ) : null}

      <button
        type="button"
        onClick={handleVersionTap}
        className="mx-auto block text-center text-[12px] text-[var(--ink-2)] cursor-default select-none"
      >
        Taawun v{APP_CONFIG.version} · {dataSource === "supabase" ? "Supabase connected" : "Mock data"}
        {process.env.NODE_ENV !== "production" ? " · Triple-tap for demo controls" : ""}
      </button>
    </div>
  );
}
