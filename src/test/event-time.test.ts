import { describe, expect, it } from "vitest";

import { buildIcs, countdownState, googleCalendarUrl } from "@/lib/event-time";

const event = { date: "2026-12-25", timezone: "America/New_York", arrivalTime: null, endTime: null };

describe("Christmas countdown", () => {
  it("shows days only until an arrival time is set", () => {
    expect(countdownState(event, new Date("2026-12-20T15:00:00Z"))).toEqual({ kind: "days", days: 5 });
  });

  it("counts to the arrival time in the event timezone once it is set", () => {
    const timed = { ...event, arrivalTime: "14:00:00" };
    // 2 PM Eastern on Dec 25 is 19:00 UTC.
    expect(countdownState(timed, new Date("2026-12-24T18:30:00Z"))).toEqual({
      kind: "time",
      days: 1,
      hours: 0,
      minutes: 30,
    });
  });

  it("uses the event timezone to decide when it is Christmas Day", () => {
    // 03:00 UTC on Dec 25 is still Dec 24 in New York.
    expect(countdownState(event, new Date("2026-12-25T03:00:00Z"))).toEqual({ kind: "days", days: 1 });
    expect(countdownState(event, new Date("2026-12-25T15:00:00Z"))).toEqual({ kind: "today" });
    expect(countdownState(event, new Date("2026-12-26T15:00:00Z"))).toEqual({ kind: "after" });
  });
});

describe("calendar actions", () => {
  const details = { ...event, title: "Christmas At The Krausses’", address: null, description: null, uid: "x" };

  it("are unavailable until an arrival time is saved", () => {
    expect(buildIcs(details)).toBeNull();
    expect(googleCalendarUrl(details)).toBeNull();
  });

  it("use the saved time in the event timezone", () => {
    const ics = buildIcs({ ...details, arrivalTime: "14:00:00", endTime: "19:30:00" });
    expect(ics).toContain("DTSTART;TZID=America/New_York:20261225T140000");
    expect(ics).toContain("DTEND;TZID=America/New_York:20261225T193000");
  });
});
