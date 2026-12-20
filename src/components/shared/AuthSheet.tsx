"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { IconBrandGoogle, IconMail } from "@tabler/icons-react";
import { getActiveDataSource, repos } from "@/data";
import { useSignInDemo, useUpdateProfile } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { BottomSheet } from "@/components/ui/overlays";
import { Button } from "@/components/ui/primitives";

export function AuthSheet() {
  const qc = useQueryClient();
  const open = useUiStore((s) => s.authSheetOpen);
  const setOpen = useUiStore((s) => s.setAuthSheetOpen);
  const consumePending = useUiStore((s) => s.consumePendingAuthAction);
  const pushToast = useUiStore((s) => s.pushToast);

  const signInDemo = useSignInDemo();
  const updateProfile = useUpdateProfile();

  const isMock = getActiveDataSource() === "mock";
  const [step, setStep] = useState<"choose" | "otp" | "name">("choose");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [userIdForName, setUserIdForName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const completeAndResume = () => {
    qc.invalidateQueries();
    setOpen(false);
    setStep("choose");
    setOtp("");
    consumePending();
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await repos.auth.signInWithGoogle();
      if (isMock) {
        pushToast("Signed in (mock)", "success");
        completeAndResume();
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Could not start Google sign-in", "danger");
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim().includes("@")) {
      pushToast("Enter a valid email address", "danger");
      return;
    }
    setBusy(true);
    try {
      await repos.auth.signInWithEmailOtp(email);
      pushToast("Check your email for the code or magic link", "success");
      setStep("otp");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Could not send code", "danger");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const session = await repos.auth.verifyEmailOtp(email, otp);
      if (session && !session.profile.displayName.trim()) {
        setUserIdForName(session.userId);
        setStep("name");
        return;
      }
      pushToast("Assalamu alaikum! You’re signed in.", "success");
      completeAndResume();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Invalid code", "danger");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userIdForName || !displayName.trim()) return;
    setBusy(true);
    try {
      await updateProfile.mutateAsync({
        userId: userIdForName,
        patch: { displayName: displayName.trim() },
      });
      pushToast("Assalamu alaikum, " + displayName.trim(), "success");
      completeAndResume();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Could not save name", "danger");
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Sign in to Taawun">
      {step === "choose" ? (
        <div className="space-y-4">
          <p className="text-[14px] text-[var(--ink-2)]">
            Guests can browse everything freely. Sign in to add a listing, save favorites, write a review, request help privately, or report a donation.
          </p>

          <Button fullWidth size="lg" variant="secondary" onClick={handleGoogle} disabled={busy}>
            <IconBrandGoogle size={19} stroke={1.9} />
            Continue with Google
          </Button>

          <form onSubmit={handleSendOtp} className="space-y-2.5 border-t border-[var(--border)] pt-3">
            <label htmlFor="auth-email" className="block text-[13px] font-medium text-[var(--ink)]">
              Continue with Email (magic link or 6-digit code)
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px] text-[var(--ink)]"
            />
            <Button type="submit" fullWidth disabled={busy}>
              <IconMail size={18} stroke={1.8} />
              {busy ? "Sending…" : "Send sign-in code"}
            </Button>
          </form>

          {isMock ? (
            <Button
              fullWidth
              variant="ghost"
              onClick={async () => {
                await signInDemo.mutateAsync("user");
                pushToast("Signed in as demo user", "success");
                completeAndResume();
              }}
            >
              Continue as demo user (mock mode)
            </Button>
          ) : null}
        </div>
      ) : null}

      {step === "otp" ? (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <p className="text-[14px] text-[var(--ink-2)]">
            We sent a sign-in link and code to <strong className="text-[var(--ink)]">{email}</strong>. Enter the 6-digit code below or tap the link in your email.
          </p>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
            className="min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-center font-mono text-[20px] tracking-widest text-[var(--ink)]"
          />
          <Button type="submit" fullWidth size="lg" disabled={busy}>
            {busy ? "Verifying…" : "Verify & sign in"}
          </Button>
          <Button variant="ghost" fullWidth onClick={() => setStep("choose")}>
            Use a different email
          </Button>
        </form>
      ) : null}

      {step === "name" ? (
        <form onSubmit={handleSaveName} className="space-y-4">
          <p className="text-[15px] text-[var(--ink)]">
            Assalamu alaikum! What should we call you?
          </p>
          <input
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your display name"
            className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[15px] text-[var(--ink)]"
          />
          <Button type="submit" fullWidth size="lg" disabled={busy || !displayName.trim()}>
            Save & continue
          </Button>
        </form>
      ) : null}
    </BottomSheet>
  );
}
