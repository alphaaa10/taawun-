import { TopBar } from "@/components/ui/navigation";
import { Card } from "@/components/ui/primitives";

export default function TermsPage() {
  return (
    <div className="pb-24">
      <TopBar title="Terms of use" backHref="/me" />
      <div className="space-y-4 p-4">
        <div className="rounded-xl bg-[var(--cream)] p-3 text-[13px] text-[var(--cream-ink)]">
          <strong>Draft document:</strong> Plain-language draft that needs review by a qualified lawyer before public launch.
        </div>
        <Card className="space-y-3 p-4 text-[14px] leading-relaxed text-[var(--ink-2)]">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">What Taawun is</h2>
          <p>
            Taawun is a neighbourhood directory and information platform for local businesses, masjids, prayer timings, and community charity campaigns.
          </p>
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Donations disclaimer</h2>
          <p>
            Taawun never receives, holds, transfers, or processes money. Payment details (UPI, bank, cash contact) belong solely to the verified masjid or organizer. Donors should verify details directly with the masjid before donating.
          </p>
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Business listings</h2>
          <p>
            Listings are submitted by owners and reviewed by community moderators. Tags such as “Halal” are self-declared unless explicitly marked verified by a moderator.
          </p>
        </Card>
      </div>
    </div>
  );
}
