/**
 * Form checks, matching backend/schemas.py. shared/validation-cases.json keeps the two in step.
 * Inputs arrive as form strings (or numbers); outputs are what the API takes.
 */
import { z } from "zod";

export const MESSAGES = {
  name: "Name is required",
  website: "Enter a web address, like acme.com",
  email: "Enter an email, like dana@example.com",
  value: "Value must be 0 or more",
  valueTooLarge: "Value must be at most $1,000,000,000,000",
  probability: "Probability must be from 0 to 100",
  stage: "Choose a stage",
  organization: "Choose an organization",
  status: "Choose a status",
  description: "Description is required",
  type: "Choose a type",
  stageChange: "This type is added automatically",
  date: "Enter a date, like 2026-11-18",
  when: "Enter a date and time",
} as const;

const WEBSITE_RE = /^(https?:\/\/)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** The same limits as backend/schemas.py: ids stay exact as JavaScript numbers; values in dollars. */
export const MAX_ID = Number.MAX_SAFE_INTEGER;
export const MAX_VALUE = 1_000_000_000_000;

const isBlank = (v: unknown) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");
const trimmed = (v: unknown) => (typeof v === "string" ? v.trim() : v);
const blankToUndefined = (v: unknown) => (isBlank(v) ? undefined : trimmed(v));
const toNumber = (v: unknown) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v)) : v);

const name = z.preprocess(
  trimmed,
  z.string({ required_error: MESSAGES.name, invalid_type_error: MESSAGES.name }).min(1, MESSAGES.name),
);
const optionalText = z.preprocess(blankToUndefined, z.string().optional());
const website = z.preprocess(blankToUndefined, z.string().regex(WEBSITE_RE, MESSAGES.website).optional());
const email = z.preprocess(blankToUndefined, z.string().regex(EMAIL_RE, MESSAGES.email).optional());
const optionalDate = z.preprocess(blankToUndefined, z.string().regex(DATE_RE, MESSAGES.date).optional());

const id = (message: string) =>
  z.preprocess(
    toNumber,
    z
      .number({ required_error: message, invalid_type_error: message })
      .int(message)
      .positive(message)
      .max(MAX_ID, message),
  );
const optionalId = z.preprocess(
  (v) => (isBlank(v) ? undefined : toNumber(v)),
  z.number().int().positive().max(MAX_ID).optional(),
);

const value = z.preprocess(
  (v) => (isBlank(v) ? 0 : toNumber(v)),
  z
    .number({ invalid_type_error: MESSAGES.value })
    .finite(MESSAGES.value)
    .min(0, MESSAGES.value)
    .max(MAX_VALUE, MESSAGES.valueTooLarge),
);
const probability = z.preprocess(
  (v) => (isBlank(v) ? undefined : toNumber(v)),
  z
    .number({ invalid_type_error: MESSAGES.probability })
    .int(MESSAGES.probability)
    .min(0, MESSAGES.probability)
    .max(100, MESSAGES.probability)
    .optional(),
);

const STAGE_KEYS = ["new", "qualified", "proposal", "negotiation", "won", "lost"] as const;
const stage = z.enum(STAGE_KEYS, { errorMap: () => ({ message: MESSAGES.stage }) });
const status = z.enum(["lead", "qualified", "customer"], { errorMap: () => ({ message: MESSAGES.status }) });

export const organizationSchema = z.object({
  name,
  website,
  industry: optionalText,
  notes: optionalText,
});

export const contactSchema = z.object({
  name,
  email,
  phone: optionalText,
  job_title: optionalText,
  organization_id: optionalId,
  status: status.default("lead"),
});

export const dealSchema = z.object({
  name,
  organization_id: id(MESSAGES.organization),
  contact_id: optionalId,
  stage: stage.default("new"),
  value,
  probability,
  close_date: optionalDate,
});

export const activitySchema = z.object({
  type: z.string({ required_error: MESSAGES.type }).superRefine((v, ctx) => {
    if (v === "stage_change") ctx.addIssue({ code: z.ZodIssueCode.custom, message: MESSAGES.stageChange });
    else if (!["note", "call", "email"].includes(v))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: MESSAGES.type });
  }),
  description: z.preprocess(trimmed, z.string({ required_error: MESSAGES.description }).min(1, MESSAGES.description)),
  occurred_at: z.preprocess(blankToUndefined, z.string().optional()),
  follow_up_date: optionalDate,
  contact_id: optionalId,
  deal_id: optionalId,
});

export const schemas = {
  organization: organizationSchema,
  contact: contactSchema,
  deal: dealSchema,
  activity: activitySchema,
};

export type OrganizationValues = z.output<typeof organizationSchema>;
export type ContactValues = z.output<typeof contactSchema>;
export type DealValues = z.output<typeof dealSchema>;
export type ActivityValues = z.output<typeof activitySchema>;

/** Turn undefined into null so a cleared optional field is cleared on the server too. */
export function forApi<T extends Record<string, unknown>>(values: T, keysToSend?: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keysToSend ?? Object.keys(values)) {
    out[key] = values[key] === undefined ? null : values[key];
  }
  return out;
}
