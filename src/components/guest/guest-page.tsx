import { Link } from "@tanstack/react-router";
import { useState } from "react";

import logoAsset from "@/assets/logo.webp.asset.json";
import { Button } from "@/components/ui/button";
import { formatEventDate, formatTime } from "@/lib/event-time";
import type { GuestState } from "@/lib/guest-types";

import { FoodSection, type FoodFilter } from "./food-section";
import { GoldRule } from "./ornaments";
import { PlaylistSection } from "./playlist-section";
import { RsvpSection } from "./rsvp-section";
import { Snowfall } from "./snowfall";
import { TheDay } from "./the-day";
import { TriviaSection } from "./trivia-section";

export function GuestPage({
  state,
  foodFilter,
  onFoodFilterChange,
}: {
  state: GuestState;
  foodFilter: FoodFilter;
  onFoodFilterChange: (filter: FoodFilter) => void;
}) {
  const { event, household } = state;
  const [dishFocus, setDishFocus] = useState(0);

  const nav = [
    { href: "#the-day", label: "The Day" },
    { href: "#rsvp", label: "RSVP" },
    { href: "#food", label: "What to Bring" },
    ...(event.showTrivia ? [{ href: "#trivia", label: "Trivia" }] : []),
    ...(event.showPlaylist ? [{ href: "#playlist", label: "Christmas Playlist" }] : []),
  ];

  return (
    <div className="relative z-10 pb-20 md:pb-0">
      <Snowfall />
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm">
        <nav
          aria-label="Sections"
          className="mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto px-3 sm:justify-center"
        >
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-sm px-3 py-4 text-sm font-medium text-ivory/90 transition-colors hover:text-gold"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main>
        <section className="bg-linear-to-b from-logo-bg from-70% to-background px-5 pb-14 pt-6 text-center sm:pb-20 sm:pt-10">
          <h1 className="sr-only">Christmas At The Krausses’</h1>
          <img
            src={event.logoUrl ?? logoAsset.url}
            alt="Christmas at the Krausses’ ornament logo"
            width={1254}
            height={1254}
            fetchPriority="high"
            className="logo-blend mx-auto h-auto w-[min(70vw,17rem)] sm:w-96 lg:w-[28rem]"
          />
          <p className="-mt-1 font-script text-4xl text-gold sm:text-5xl">You’re invited</p>
          <p className="mx-auto mt-3 max-w-xl font-display text-2xl leading-snug text-balance sm:text-3xl">
            Good food. Family traditions. A little friendly competition.
          </p>
          <GoldRule className="my-5" />
          <p className="eyebrow text-ivory/90">Christmas Day</p>
          <p className="mt-2 font-display text-2xl">{formatEventDate(event.date)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {event.arrivalTime ? `Arrive at ${formatTime(event.arrivalTime)}` : "Details coming soon"}
          </p>
          <div className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Button asChild size="lg">
              <a href="#rsvp">RSVP for our family</a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#food">See what everyone’s bringing</a>
            </Button>
          </div>
        </section>

        <TheDay event={event} />
        <RsvpSection
          household={household}
          rsvpDeadline={event.rsvpDeadline}
          onAddDish={() => setDishFocus((n) => n + 1)}
        />
        <FoodSection
          dishes={state.dishes}
          household={household}
          filter={foodFilter}
          onFilterChange={onFoodFilterChange}
          focusSignal={dishFocus}
        />
        {event.showTrivia ? <TriviaSection event={event} champions={state.champions} /> : null}
        {event.showPlaylist ? (
          <PlaylistSection
            songs={state.songs}
            household={household}
            playlistUrl={event.playlistUrl}
          />
        ) : null}
      </main>

      <footer className="border-t px-5 py-10 text-center text-sm text-muted-foreground">
        <p className="font-display text-xl italic text-ivory/90">With love, the Krauss family</p>
        <p className="mt-4">
          <Link to="/auth" className="underline underline-offset-4">
            Host sign-in
          </Link>
        </p>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t bg-background/95 px-3 py-2 backdrop-blur-sm md:hidden">
        <Button asChild>
          <a href="#rsvp">RSVP</a>
        </Button>
        <Button asChild variant="outline">
          <a href="#food">Bring a dish</a>
        </Button>
      </div>
    </div>
  );
}
