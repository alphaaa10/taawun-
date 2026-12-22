import { z } from "zod";
import { APP_CONFIG } from "@/config/app";

const indianPhoneRegex = /^(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$|^(?:\+91[\s-]?)?90000[\s-]?\d{5}$/;

export const indianPhoneSchema = z
  .string()
  .trim()
  .min(10, "Enter a valid 10-digit Indian phone number")
  .refine(
    (val) => {
      const digits = val.replace(/\D/g, "");
      if (digits.length === 10) return /^[6-9]\d{9}$/.test(digits);
      if (digits.length === 12 && digits.startsWith("91")) {
        return /^91[6-9]\d{9}$/.test(digits);
      }
      return indianPhoneRegex.test(val);
    },
    { message: "Enter a valid Indian mobile number (e.g. +91 98200 12345)" },
  );

export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM format");

export const timeRangeSchema = z.object({
  open: timeStringSchema,
  close: timeStringSchema,
});

export const weekdayScheduleSchema = z.object({
  closed: z.boolean(),
  ranges: z.array(timeRangeSchema),
});

export const weeklyHoursSchema = z.object({
  mode: z.enum(["custom", "24h", "appointment"]),
  days: z.object({
    mon: weekdayScheduleSchema,
    tue: weekdayScheduleSchema,
    wed: weekdayScheduleSchema,
    thu: weekdayScheduleSchema,
    fri: weekdayScheduleSchema,
    sat: weekdayScheduleSchema,
    sun: weekdayScheduleSchema,
  }),
});

export const businessDraftSchema = z
  .object({
    name: z.string().trim().min(2, "Business name is required").max(80),
    categoryIds: z
      .array(z.string())
      .min(1, "Pick at least 1 category")
      .max(3, "Pick up to 3 categories"),
    description: z
      .string()
      .trim()
      .min(10, "Write a short description (at least 10 characters)")
      .max(APP_CONFIG.businessDescMaxLength),
    phone: indianPhoneSchema,
    whatsappSameAsPhone: z.boolean(),
    whatsapp: z.string().trim().optional(),
    showPhone: z.boolean(),
    showWhatsapp: z.boolean(),
    email: z.string().trim().email("Enter a valid email").or(z.literal("")).optional(),
    website: z.string().trim().url("Enter a valid URL (https://...)").or(z.literal("")).optional(),
    googleMapsUrl: z
      .string()
      .trim()
      .url("Enter a valid Google Maps / Business Profile URL (https://...)")
      .or(z.literal(""))
      .optional(),
    instagram: z.string().trim().max(60).optional(),
    addressText: z.string().trim().min(5, "Address is required").max(200),
    landmark: z.string().trim().max(120).optional(),
    locality: z.string().trim().min(2, "Select a locality"),
    city: z.string().trim().min(2).default(APP_CONFIG.defaultCity),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    hours: weeklyHoursSchema,
    languages: z.array(z.string()).min(1, "Select at least one language"),
    tags: z.array(z.enum(["Muslim-owned", "Halal", "Home visit", "Free estimate"])),
    logoUrl: z.string().optional(),
    photos: z.array(z.object({ id: z.string(), url: z.string(), alt: z.string(), sort: z.number() })).max(3),
  })
  .refine((data) => data.showPhone || data.showWhatsapp, {
    message: "At least one contact button (Call or WhatsApp) must be turned on",
    path: ["showPhone"],
  });

export type BusinessDraftInput = z.infer<typeof businessDraftSchema>;

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Choose 1 to 5 stars").max(5),
  body: z.string().trim().max(APP_CONFIG.reviewMaxLength),
});

export type ReviewInput = z.infer<typeof reviewSchema>;

export const pledgeSchema = z.object({
  amount: z.number().positive("Enter an amount greater than 0").max(10000000),
  mode: z.enum(["upi", "bank", "cash"]),
  isAnonymous: z.boolean(),
  note: z.string().trim().max(240).optional(),
});

export type PledgeInput = z.infer<typeof pledgeSchema>;

export const helpRequestSchema = z.object({
  needCategory: z.enum([
    "food_ration",
    "medical",
    "education_fees",
    "rent_utilities",
    "marriage_assistance",
    "other",
  ]),
  householdSize: z.number().int().min(1, "At least 1 person").max(30),
  description: z.string().trim().max(APP_CONFIG.helpDescMaxLength).optional(),
  locality: z.string().trim().min(2, "Choose your locality"),
  approxLat: z.number().optional(),
  approxLng: z.number().optional(),
  contactPhone: indianPhoneSchema,
  contactWhatsapp: z.string().trim().optional(),
  assignedMasjidId: z.string().min(1, "Choose a masjid to verify your request"),
  consent: z.literal(true, {
    message: "Please confirm you understand who can view these details",
  }),
});

export type HelpRequestInput = z.infer<typeof helpRequestSchema>;

export const volunteerSchema = z.object({
  skills: z
    .array(z.enum(["deliver_food", "transport", "medical_help", "teaching", "other"]))
    .min(1, "Choose at least one skill"),
  areas: z.array(z.string()).min(1, "Select at least 1 area").max(3, "Up to 3 areas"),
  days: z.array(z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"])).min(1, "Pick at least 1 day"),
  slots: z.array(z.enum(["morning", "afternoon", "evening"])).min(1, "Pick at least 1 time slot"),
  hasVehicle: z.boolean(),
  phone: indianPhoneSchema,
  masjidId: z.string().min(1, "Choose a masjid for verification"),
});

export type VolunteerInput = z.infer<typeof volunteerSchema>;

export const reportSchema = z.object({
  reason: z.string().trim().min(2, "Select a reason"),
  note: z.string().trim().max(400).optional(),
});

export type ReportInput = z.infer<typeof reportSchema>;

export const announcementSchema = z.object({
  type: z.enum(["general", "event", "janaza", "urgent"]),
  title: z.string().trim().min(3, "Title is required").max(120),
  body: z.string().trim().min(5, "Details are required").max(800),
  deceasedName: z.string().trim().max(80).optional(),
  placeText: z.string().trim().max(160).optional(),
  eventAt: z.string().optional(),
  expiresAt: z.string().min(1, "Expiry is required"),
});

export const campaignCreateSchema = z.object({
  type: z.enum(["general", "family_need", "seasonal"]),
  title: z.string().trim().min(4, "Title is required").max(100),
  description: z.string().trim().min(15, "Description is required").max(1000),
  locality: z.string().trim().min(2),
  goalAmount: z.number().positive().optional(),
  urgency: z.enum(["normal", "urgent"]),
  deadline: z.string().optional(),
});

export const masjidClaimSchema = z.object({
  roleTitle: z.string().trim().min(2, "Enter your role (e.g. Secretary, Imam)"),
  phone: indianPhoneSchema,
  note: z.string().trim().min(5, "Add a brief verification note").max(400),
  proofUrl: z.string().optional(),
});
