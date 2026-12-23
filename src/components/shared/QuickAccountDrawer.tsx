"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  IconBell,
  IconBuildingStore,
  IconCheck,
  IconChevronRight,
  IconHeart,
  IconLogout,
  IconPencil,
  IconSettings,
  IconShieldCheck,
  IconX,
} from "@tabler/icons-react";
import { useSession, useSignOut, useUpdateProfile } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { Badge } from "@/components/ui/feedback";
import { Button } from "@/components/ui/primitives";
import { AvatarUploader } from "@/components/shared/AvatarUploader";

interface QuickAccountDrawerProps {
  open: boolean;
  onClose: () => void;
  unreadCount?: number;
}

export function QuickAccountDrawer({
  open,
  onClose,
  unreadCount = 0,
}: QuickAccountDrawerProps) {
  const { data: session } = useSession();
  const signOut = useSignOut();
  const updateProfile = useUpdateProfile();
  const pushToast = useUiStore((s) => s.pushToast);

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [areaText, setAreaText] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !session) return null;

  const isStaff =
    session.role === "moderator" ||
    session.role === "admin" ||
    session.role === "super_admin";

  const startEdit = () => {
    setDisplayName(session.profile.displayName || "");
    setAreaText(session.profile.areaText || "");
    setPhone(session.profile.phone || "");
    setEditing(true);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayName.trim();
    if (!cleanName) {
      pushToast("Name cannot be empty", "danger");
      return;
    }
    try {
      await updateProfile.mutateAsync({
        userId: session.userId,
        patch: {
          displayName: cleanName,
          areaText: areaText.trim(),
          phone: phone.trim() || undefined,
        },
      });
      setEditing(false);
      pushToast("Profile updated", "success");
    } catch {
      pushToast("Could not update profile", "danger");
    }
  };

  const handleAvatarChange = async (nextUrl: string) => {
    try {
      await updateProfile.mutateAsync({
        userId: session.userId,
        patch: { avatarUrl: nextUrl },
      });
      pushToast(nextUrl ? "Profile photo updated" : "Profile photo removed", "success");
    } catch {
      pushToast("Could not update profile photo", "danger");
    }
  };

  const quickLinks = [
    { href: "/me/businesses", label: "My businesses", icon: IconBuildingStore },
    { href: "/me/favorites", label: "Saved", icon: IconHeart },
    {
      href: "/me/notifications",
      label: "Notifications",
      icon: IconBell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { href: "/me/settings", label: "Settings", icon: IconSettings },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Account menu"
    >
      <div
        className="absolute inset-0 bg-black/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-[min(320px,86vw)] flex-col bg-[var(--surface)] shadow-xl pt-safe pb-safe">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3.5">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Account</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[var(--ink-2)] hover:bg-[var(--page)] hover:text-[var(--ink)]"
          >
            <IconX size={20} stroke={1.8} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Profile photo & editable details */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--page)] p-3.5 space-y-3">
            <AvatarUploader
              name={session.profile.displayName || "User"}
              value={session.profile.avatarUrl}
              tint="green"
              label=""
              hint="Tap photo to change avatar"
              disabled={updateProfile.isPending}
              onChange={handleAvatarChange}
            />

            {editing ? (
              <form onSubmit={handleSaveDetails} className="space-y-2.5">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--ink-2)]">
                    Name
                  </label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--ink-2)]">
                    Area / locality
                  </label>
                  <input
                    value={areaText}
                    onChange={(e) => setAreaText(e.target.value)}
                    placeholder="e.g. Vasai West"
                    className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--ink-2)]">
                    Phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98200 12345"
                    className="min-h-10 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[14px]"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    fullWidth
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    fullWidth
                    disabled={updateProfile.isPending}
                  >
                    <IconCheck size={15} stroke={2} />
                    Save
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[16px] font-semibold text-[var(--ink)]">
                    {session.profile.displayName || "Member"}
                  </div>
                  <div className="truncate text-[13px] text-[var(--ink-2)]">
                    {session.profile.areaText}
                  </div>
                  {session.profile.phone ? (
                    <div className="truncate text-[12px] text-[var(--ink-2)]">
                      {session.profile.phone}
                    </div>
                  ) : null}
                  <div className="mt-1.5">
                    <Badge variant="neutral">{session.role.replace("_", " ")}</Badge>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startEdit}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--page)]"
                >
                  <IconPencil size={13} stroke={1.8} />
                  Edit
                </button>
              </div>
            )}
          </div>

          {/* Admin dashboard shortcut */}
          {isStaff ? (
            <Link
              href="/admin"
              onClick={onClose}
              className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-[var(--green)]/25 bg-[var(--green-tint)] px-3.5 text-[14px] font-semibold text-[var(--green-dark)] hover:opacity-95"
            >
              <span className="flex items-center gap-2.5">
                <IconShieldCheck size={19} stroke={1.9} />
                {session.role === "super_admin" ? "Admin dashboard" : "Moderator queue"}
              </span>
              <IconChevronRight size={17} stroke={1.8} />
            </Link>
          ) : null}

          {/* Frequently used links */}
          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className="flex min-h-12 items-center justify-between gap-3 px-3.5 text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--page)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={18} stroke={1.7} className="text-[var(--indigo)]" />
                    {item.label}
                  </span>
                  <span className="flex items-center gap-2">
                    {item.badge ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--indigo)] px-1.5 text-[11px] font-semibold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                    <IconChevronRight size={16} stroke={1.7} className="text-[var(--ink-2)]" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[var(--border)] p-4">
          <Button
            variant="secondary"
            fullWidth
            onClick={async () => {
              await signOut.mutateAsync();
              onClose();
              pushToast("Signed out", "info");
            }}
          >
            <IconLogout size={17} stroke={1.8} />
            Sign out
          </Button>
        </div>
      </aside>
    </div>
  );
}
