import { describe, expect, it } from "vitest";

import { attendanceTotals, rsvpSchema } from "@/lib/rsvp";

const base = {
  householdName: "The Millers",
  contactName: "Dana",
  adults: 0,
  children: 0,
  email: "",
  note: "",
};

describe("household RSVP rules", () => {
  it("requires at least one guest for an attending household", () => {
    expect(rsvpSchema.safeParse({ ...base, status: "attending" }).success).toBe(false);
    expect(rsvpSchema.safeParse({ ...base, status: "attending", children: 1 }).success).toBe(true);
  });

  it("rejects negative counts", () => {
    expect(rsvpSchema.safeParse({ ...base, status: "attending", adults: -1, children: 3 }).success).toBe(false);
  });

  it("lets a declining household respond with no guests", () => {
    expect(rsvpSchema.safeParse({ ...base, status: "declined" }).success).toBe(true);
  });

  it("keeps tentative and declined households out of the confirmed totals", () => {
    const totals = attendanceTotals([
      { status: "attending", adults: 2, children: 1 },
      { status: "attending", adults: 1, children: 0 },
      { status: "tentative", adults: 4, children: 2 },
      { status: "declined", adults: 3, children: 3 },
    ]);
    expect(totals.attending).toEqual({ households: 2, adults: 3, children: 1 });
    expect(totals.tentative).toEqual({ households: 1, adults: 4, children: 2 });
    expect(totals.declined).toEqual({ households: 1, adults: 0, children: 0 });
  });
});
