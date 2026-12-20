"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useSignInDemo } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { Button, Card } from "@/components/ui/primitives";

export default function AuthPage() {
  const router = useRouter();
  const signIn = useSignInDemo();
  const pushToast = useUiStore((s) => s.pushToast);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <Card className="w-full max-w-[380px] space-y-5 p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/taawun-dome.svg" alt="" className="mx-auto h-16 w-24" />
        <div>
          <h1 className="text-[24px] font-semibold text-[var(--ink)]">Taawun</h1>
          <p className="font-arabic text-[15px] text-[var(--ink-2)]" dir="rtl">السلام عليكم</p>
        </div>
        <p className="text-[14px] text-[var(--ink-2)]">
          Sign in to list a business, save favorites, submit a private help request, or follow masjids.
        </p>
        <Button
          fullWidth
          size="lg"
          onClick={async () => {
            await signIn.mutateAsync("user");
            pushToast("Signed in as demo user", "success");
            router.replace("/");
          }}
        >
          Continue as demo user
        </Button>
        <p className="text-[12px] text-[var(--ink-2)]">
          Phase 1 mock login. Google & Email OTP sign-in activate in Phase 2 (Supabase).
        </p>
      </Card>
    </div>
  );
}
