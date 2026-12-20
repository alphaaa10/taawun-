import { TopBar } from "@/components/ui/navigation";
import { Card } from "@/components/ui/primitives";

export default function PrivacyPage() {
  return (
    <div className="pb-24">
      <TopBar title="Privacy policy" backHref="/me" />
      <div className="space-y-4 p-4">
        <div className="rounded-xl bg-[var(--cream)] p-3 text-[13px] text-[var(--cream-ink)]">
          <strong>Draft document:</strong> Plain-language draft that needs review by a qualified lawyer before public launch.
        </div>
        <Card className="space-y-3 p-4 text-[14px] leading-relaxed text-[var(--ink-2)]">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Your privacy matters</h2>
          <p>
            We do not run third-party advertising trackers or analytics at launch. Prayer times, Qibla bearing, and the Zakat calculator run completely on your device.
          </p>
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Help requests are strictly private</h2>
          <p>
            Details entered in “I need help” are never published publicly. They are visible only to you, the masjid committee you choose to verify your request, and platform moderators if required for safety. You can withdraw and delete your request at any time.
          </p>
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Account deletion</h2>
          <p>
            You can delete your account and associated data directly from Me → Settings → Delete my account.
          </p>
        </Card>
      </div>
    </div>
  );
}
