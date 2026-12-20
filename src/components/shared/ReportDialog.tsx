"use client";

import React, { useState } from "react";
import type { ReportTargetType } from "@/domain/types";
import { useCreateReport, useSession } from "@/hooks/use-queries";
import { useUiStore } from "@/store/ui-store";
import { Dialog } from "@/components/ui/overlays";
import { Button, Chip } from "@/components/ui/primitives";

const REASONS = [
  "Wrong phone or address",
  "Duplicate listing",
  "Inappropriate or disrespectful content",
  "Suspicious or misleading claim",
  "Other",
];

export function ReportDialog({
  open,
  onClose,
  targetType,
  targetId,
  targetTitle,
}: {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  targetTitle: string;
}) {
  const { data: session } = useSession();
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const pushToast = useUiStore((s) => s.pushToast);
  const createReport = useCreateReport();

  const [reason, setReason] = useState(REASONS[0]!);
  const [note, setNote] = useState("");

  const handleSubmit = async () => {
    if (!session) {
      onClose();
      setAuthSheetOpen(true);
      return;
    }
    await createReport.mutateAsync({
      reporterId: session.userId,
      targetType,
      targetId,
      targetTitle,
      input: { reason, note: note.trim() || undefined },
    });
    pushToast("Thank you. A moderator will review this gently.", "success");
    setNote("");
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Report an issue">
      <div className="space-y-4">
        <p className="text-[13px] text-[var(--ink-2)]">
          Help keep Taawun calm and trustworthy. Reporting: <strong className="text-[var(--ink)]">{targetTitle}</strong>
        </p>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <Chip key={r} selected={reason === r} onClick={() => setReason(r)}>
              {r}
            </Chip>
          ))}
        </div>
        <div>
          <label htmlFor="report-note" className="mb-1 block text-[13px] font-medium text-[var(--ink)]">
            Extra details (optional)
          </label>
          <textarea
            id="report-note"
            rows={3}
            maxLength={400}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Share anything that helps our moderators check this."
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-[14px] text-[var(--ink)]"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth onClick={handleSubmit} disabled={createReport.isPending}>
            {createReport.isPending ? "Sending…" : "Send report"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
