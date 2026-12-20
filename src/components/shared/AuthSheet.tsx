"use client";

import React, { useState } from "react";
import { BottomSheet } from "@/components/ui/overlays";
import { Button } from "@/components/ui/primitives";
import { useSignInDemo } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import type { UserRole } from "@/domain/types";

export function AuthSheet() {
  const open = useUiStore((s) => s.authSheetOpen);
  const setOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);
  const signIn = useSignInDemo();
  const [email, setEmail] = useState("");

  const handleDemo = async (role: UserRole = "user") => {
    await signIn.mutateAsync(role);
    pushToast("Signed in as demo user", "success");
    setOpen(false);
  };

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Sign in to Taawun">
      <div className="space-y-4">
        <p className="text-[14px] text-[var(--ink-2)]">
          Guests can browse everything freely. Sign in to add a listing, save favorites, write a review, request help privately, or report a donation.
        </p>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--page)] p-3.5 text-[13px] text-[var(--ink-2)]">
          Phase 1 runs on a local mock backend. Google and Email OTP sign-in turn on automatically in Phase 2 (Supabase).
        </div>
        <Button fullWidth size="lg" onClick={() => handleDemo("user")} disabled={signIn.isPending}>
          {signIn.isPending ? "Signing in…" : "Continue as demo user"}
        </Button>
        <div className="space-y-2 border-t border-[var(--border)] pt-3">
          <label className="block text-[13px] font-medium text-[var(--ink)]" htmlFor="auth-sheet-email">
            Email (Phase 2 OTP preview)
          </label>
          <input
            id="auth-sheet-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px] text-[var(--ink)]"
          />
          <Button
            variant="secondary"
            fullWidth
            onClick={() => pushToast("Email OTP activates in Phase 2 (Supabase).", "info")}
          >
            Send magic link (Phase 2)
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
