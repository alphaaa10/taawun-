import { TopBar } from "@/components/ui/navigation";
import { Card } from "@/components/ui/primitives";

export default function GuidelinesPage() {
  return (
    <div className="pb-24">
      <TopBar title="Community guidelines" backHref="/me" />
      <div className="space-y-4 p-4">
        <div className="rounded-xl bg-[var(--cream)] p-3 text-[13px] text-[var(--cream-ink)]">
          <strong>Draft document:</strong> Plain-language draft that needs review by a qualified lawyer before public launch.
        </div>
        <Card className="space-y-3 p-4 text-[14px] leading-relaxed text-[var(--ink-2)]">
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Respect & dignity</h2>
          <p>
            Keep reviews, listings, and notices polite, truthful, and respectful. Do not upload photos of people in charity campaigns or updates — share delivered items only.
          </p>
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Sober janaza notices</h2>
          <p>
            Janaza announcements are posted only by verified masjid admins and must remain respectful and accurate.
          </p>
          <h2 className="text-[16px] font-semibold text-[var(--ink)]">Reporting & moderation</h2>
          <p>
            Every listing, review, announcement, and campaign includes a Report button. Content receiving 3 independent reports is automatically hidden pending moderator review.
          </p>
        </Card>
      </div>
    </div>
  );
}
