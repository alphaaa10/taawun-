"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IconBrandGoogle, IconMail } from "@tabler/icons-react";
import { getActiveDataSource, repos } from "@/data";
import { useSession, useSignInDemo, useUpdateProfile } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { Button, Card } from "@/components/ui/primitives";

export default function AuthPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const signInDemo = useSignInDemo();
  const updateProfile = useUpdateProfile();
  const pushToast = useUiStore((s) => s.pushToast);

  const isMock = getActiveDataSource() === "mock";
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);

  // If redirected back from OAuth with a profile that has a name, go Home
  useEffect(() => {
    if (session && session.profile.displayName.trim()) {
      router.replace("/");
    }
  }, [session, router]);

  // First sign-in: ask only for a display name
  if (session && !session.profile.displayName.trim()) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
        <Card className="w-full max-w-[380px] space-y-4 p-6">
          <h1 className="text-[22px] font-semibold text-[var(--ink)]">Assalamu alaikum</h1>
          <p className="text-[14px] text-[var(--ink-2)]">
            Welcome to Taawun. Just tell us what name to greet you with.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!displayName.trim()) return;
              await updateProfile.mutateAsync({
                userId: session.userId,
                patch: { displayName: displayName.trim() },
              });
              pushToast("Welcome, " + displayName.trim(), "success");
              router.replace("/");
            }}
            className="space-y-3"
          >
            <input
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your display name"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
            />
            <Button type="submit" fullWidth size="lg">Continue</Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <Card className="w-full max-w-[380px] space-y-5 p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/taawun-dome.svg" alt="" className="mx-auto h-16 w-24" />
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--ink)]">Taawun</h1>
          <p className="font-arabic text-[15px] text-[var(--ink-2)]" dir="rtl">السلام عليكم</p>
        </div>

        <Button
          fullWidth
          size="lg"
          variant="secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await repos.auth.signInWithGoogle();
              if (isMock) router.replace("/");
            } catch (err) {
              pushToast(err instanceof Error ? err.message : "Could not sign in with Google", "danger");
            } finally {
              setBusy(false);
            }
          }}
        >
          <IconBrandGoogle size={19} stroke={1.9} />
          Continue with Google
        </Button>

        {!otpSent ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!email.includes("@")) return;
              setBusy(true);
              try {
                await repos.auth.signInWithEmailOtp(email);
                setOtpSent(true);
                pushToast("Check your email for the code or link", "success");
              } catch (err) {
                pushToast(err instanceof Error ? err.message : "Could not send code", "danger");
              } finally {
                setBusy(false);
              }
            }}
            className="space-y-2.5 text-start"
          >
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-[15px]"
            />
            <Button type="submit" fullWidth disabled={busy}>
              <IconMail size={18} stroke={1.8} />
              Send sign-in code
            </Button>
          </form>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await repos.auth.verifyEmailOtp(email, otp);
                pushToast("Signed in!", "success");
                router.replace("/");
              } catch (err) {
                pushToast(err instanceof Error ? err.message : "Invalid code", "danger");
              } finally {
                setBusy(false);
              }
            }}
            className="space-y-2.5"
          >
            <input
              type="text"
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit code"
              className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] px-3.5 text-center font-mono text-[18px] tracking-widest"
            />
            <Button type="submit" fullWidth>Verify & sign in</Button>
          </form>
        )}

        {isMock ? (
          <Button
            fullWidth
            variant="ghost"
            onClick={async () => {
              await signInDemo.mutateAsync("user");
              pushToast("Signed in as demo user", "success");
              router.replace("/");
            }}
          >
            Continue as demo user (mock mode)
          </Button>
        ) : null}
      </Card>
    </div>
  );
}
