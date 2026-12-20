import type { z } from "zod";
import type {
  businessDraftSchema,
  helpRequestSchema,
  masjidClaimSchema,
  pledgeSchema,
  reportSchema,
  reviewSchema,
  volunteerSchema,
} from "@/domain/schemas";

export type BusinessDraftInput = z.infer<typeof businessDraftSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type PledgeInput = z.infer<typeof pledgeSchema>;
export type HelpRequestInput = z.infer<typeof helpRequestSchema>;
export type VolunteerInput = z.infer<typeof volunteerSchema>;
export type ReportInput = z.infer<typeof reportSchema>;
export type MasjidClaimInputType = z.infer<typeof masjidClaimSchema>;
