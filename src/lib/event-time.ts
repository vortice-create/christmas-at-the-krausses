// Date and time helpers for the event, always worked out in the event's own timezone.

export interface EventTiming {
  date: string; // YYYY-MM-DD
  timezone: string;
  arrivalTime: string | null; // HH:MM[:SS]
  endTime: string | null;
}

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split("-").map(Number);
  return [y ?? 1970, m ?? 1, d ?? 1];
}

function timeParts(time: string): [number, number] {
  const [h, m] = time.split(":").map(Number);
  return [h ?? 0, m ?? 0];
}

export function todayInZone(timezone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = parts(from);
  const [ty, tm, td] = parts(to);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** The instant at which the wall clock in `timezone` reads `date` `time`. */
export function zonedToUtc(date: string, time: string, timezone: string): Date {
  const [y, mo, d] = parts(date);
  const [h, mi] = timeParts(time);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const get = (ps: Intl.DateTimeFormatPart[], type: string) =>
    Number(ps.find((p) => p.type === type)?.value ?? 0);
  const ps = fmt.formatToParts(new Date(guess));
  const shown = Date.UTC(
    get(ps, "year"),
    get(ps, "month") - 1,
    get(ps, "day"),
    get(ps, "hour"),
    get(ps, "minute"),
  );
  return new Date(guess - (shown - guess));
}

export type CountdownState =
  | { kind: "days"; days: number }
  | { kind: "time"; days: number; hours: number; minutes: number }
  | { kind: "today" }
  | { kind: "after" };

export function countdownState(event: EventTiming, now: Date = new Date()): CountdownState {
  const today = todayInZone(event.timezone, now);
  const days = daysBetween(today, event.date);
  if (days === 0) return { kind: "today" };
  if (days < 0) return { kind: "after" };
  if (!event.arrivalTime) return { kind: "days", days };
  const target = zonedToUtc(event.date, event.arrivalTime, event.timezone);
  const minutesLeft = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 60_000));
  return {
    kind: "time",
    days: Math.floor(minutesLeft / 1440),
    hours: Math.floor((minutesLeft % 1440) / 60),
    minutes: minutesLeft % 60,
  };
}

export function formatEventDate(date: string): string {
  const [y, m, d] = parts(date);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatTime(time: string): string {
  const [h, m] = timeParts(time);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function localStamp(date: string, time: string): string {
  const [h, m] = timeParts(time);
  return `${date.replace(/-/g, "")}T${String(h).padStart(2, "0")}${String(m).padStart(2, "0")}00`;
}

function icsEscape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export interface CalendarDetails extends EventTiming {
  title: string;
  address: string | null;
  description: string | null;
  uid: string;
}

/** Null until an arrival time is saved: there is nothing accurate to put on a calendar. */
export function buildIcs(event: CalendarDetails, now: Date = new Date()): string | null {
  if (!event.arrivalTime) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Christmas At The Krausses’//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART;TZID=${event.timezone}:${localStamp(event.date, event.arrivalTime)}`,
  ];
  if (event.endTime) {
    lines.push(`DTEND;TZID=${event.timezone}:${localStamp(event.date, event.endTime)}`);
  }
  lines.push(`SUMMARY:${icsEscape(event.title)}`);
  if (event.address) lines.push(`LOCATION:${icsEscape(event.address)}`);
  if (event.description) lines.push(`DESCRIPTION:${icsEscape(event.description)}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

export function googleCalendarUrl(event: CalendarDetails): string | null {
  if (!event.arrivalTime) return null;
  const start = localStamp(event.date, event.arrivalTime);
  const end = event.endTime ? localStamp(event.date, event.endTime) : start;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${start}/${end}`,
    ctz: event.timezone,
  });
  if (event.address) params.set("location", event.address);
  if (event.description) params.set("details", event.description);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function directionsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
