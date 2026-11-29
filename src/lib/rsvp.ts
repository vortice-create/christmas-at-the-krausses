import { z } from "zod";

export const ATTENDANCE = ["attending", "tentative", "declined"] as const;
export type Attendance = (typeof ATTENDANCE)[number];

export const ATTENDANCE_LABEL: Record<Attendance, string> = {
  attending: "We’ll be there",
  tentative: "Still figuring it out",
  declined: "We can’t make it",
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const rsvpSchema = z
  .object({
    householdName: z.string().trim().min(1, "Please add your household or family name.").max(80),
    contactName: z.string().trim().min(1, "Please add a contact name.").max(80),
    status: z.enum(ATTENDANCE),
    adults: z.number().int("Use whole numbers.").min(0, "Counts can’t be negative.").max(50),
    children: z.number().int("Use whole numbers.").min(0, "Counts can’t be negative.").max(50),
    email: z
      .string()
      .trim()
      .max(200)
      .refine((v) => v === "" || EMAIL.test(v), "That email address doesn’t look right."),
    note: z.string().trim().max(1000),
  })
  .superRefine((v, ctx) => {
    if (v.status === "attending" && v.adults + v.children < 1) {
      ctx.addIssue({
        code: "custom",
        path: ["adults"],
        message: "Please tell us how many are coming (at least one guest).",
      });
    }
  });

export type RsvpInput = z.infer<typeof rsvpSchema>;

export interface HeadcountRow {
  status: string;
  adults: number;
  children: number;
}

export interface Headcount {
  households: number;
  adults: number;
  children: number;
}

/** Confirmed totals count only "attending"; tentative and declined are reported separately. */
export function attendanceTotals(rows: readonly HeadcountRow[]): Record<Attendance, Headcount> {
  const totals: Record<Attendance, Headcount> = {
    attending: { households: 0, adults: 0, children: 0 },
    tentative: { households: 0, adults: 0, children: 0 },
    declined: { households: 0, adults: 0, children: 0 },
  };
  for (const row of rows) {
    const bucket = (ATTENDANCE as readonly string[]).includes(row.status)
      ? totals[row.status as Attendance]
      : null;
    if (!bucket) continue;
    bucket.households += 1;
    if (row.status !== "declined") {
      bucket.adults += row.adults;
      bucket.children += row.children;
    }
  }
  return totals;
}
