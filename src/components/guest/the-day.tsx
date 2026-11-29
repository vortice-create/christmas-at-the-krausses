import { CalendarPlus, MapPin } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  buildIcs,
  directionsUrl,
  formatEventDate,
  formatTime,
  googleCalendarUrl,
  type CalendarDetails,
} from "@/lib/event-time";
import type { PublicEvent } from "@/lib/guest-types";

import { Countdown } from "./countdown";
import { Section, SectionHeading, Sprig } from "./ornaments";

const paperButton =
  "border-paper-foreground/40 text-paper-foreground hover:bg-paper-foreground/10 hover:text-paper-foreground";

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="eyebrow text-paper-muted">{label}</dt>
      <dd className="mt-2 font-display text-2xl leading-snug">{children}</dd>
    </div>
  );
}

const soon = <span className="italic text-paper-muted">Details coming soon</span>;

export function TheDay({ event }: { event: PublicEvent }) {
  const calendar: CalendarDetails = {
    date: event.date,
    timezone: event.timezone,
    arrivalTime: event.arrivalTime,
    endTime: event.endTime,
    title: "Christmas At The Krausses’",
    address: event.address,
    description: event.parkingNotes ? `Parking: ${event.parkingNotes}` : null,
    uid: `christmas-${event.year}-${event.id}@krauss`,
  };
  const googleUrl = googleCalendarUrl(calendar);

  function downloadIcs() {
    const ics = buildIcs(calendar);
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `christmas-at-the-krausses-${event.year}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Section id="the-day">
      <SectionHeading eyebrow="The Day" title="Christmas Day with the family" />
      {event.showCountdown ? (
        <div className="-mt-4 mb-10 text-center">
          <Countdown event={event} thankYouMessage={event.thankYouMessage} />
        </div>
      ) : null}

      <div className="mx-auto max-w-3xl rounded-sm border border-gold/60 bg-paper p-1.5 text-paper-foreground shadow-2xl">
        <div className="rounded-sm border border-paper-foreground/15 px-6 py-10 sm:px-12">
          {event.welcomeMessage ? (
            <p className="mx-auto mb-8 max-w-xl whitespace-pre-line text-center font-display text-2xl italic leading-relaxed">
              {event.welcomeMessage}
            </p>
          ) : null}
          <dl className="grid gap-8 text-center sm:grid-cols-2">
            <Detail label="When">
              {formatEventDate(event.date)}
              <br />
              {event.arrivalTime ? (
                <span>
                  Arrive at {formatTime(event.arrivalTime)}
                  {event.endTime ? ` · until ${formatTime(event.endTime)}` : ""}
                </span>
              ) : (
                soon
              )}
            </Detail>
            <Detail label="Where">
              {event.address ? <span className="whitespace-pre-line">{event.address}</span> : soon}
            </Detail>
            {event.rsvpDeadline ? (
              <Detail label="Kindly reply by">{formatEventDate(event.rsvpDeadline)}</Detail>
            ) : null}
            {event.parkingNotes ? (
              <Detail label="Parking">
                <span className="whitespace-pre-line text-xl">{event.parkingNotes}</span>
              </Detail>
            ) : null}
          </dl>

          {event.address || googleUrl ? (
            <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              {event.address ? (
                <Button asChild variant="outline" className={paperButton}>
                  <a href={directionsUrl(event.address)} target="_blank" rel="noreferrer">
                    <MapPin /> Get directions
                  </a>
                </Button>
              ) : null}
              {googleUrl ? (
                <>
                  <Button type="button" variant="outline" className={paperButton} onClick={downloadIcs}>
                    <CalendarPlus /> Add to calendar (.ics)
                  </Button>
                  <Button asChild variant="outline" className={paperButton}>
                    <a href={googleUrl} target="_blank" rel="noreferrer">
                      <CalendarPlus /> Google Calendar
                    </a>
                  </Button>
                </>
              ) : null}
            </div>
          ) : null}
          <Sprig className="mx-auto mt-10 text-paper-foreground/50" />
        </div>
      </div>
    </Section>
  );
}
