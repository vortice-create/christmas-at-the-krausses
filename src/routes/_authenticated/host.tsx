import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";

import { HostAccess, HostYears } from "@/components/host/host-access";
import { HostGuests } from "@/components/host/host-guests";
import { HostFood, HostSongs } from "@/components/host/host-lists";
import { HostSettings, HostTrivia } from "@/components/host/host-settings";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { hostEventDataQuery, hostEventsQuery, hostRoleQuery, type EventRow } from "@/lib/host-data";
import { cn } from "@/lib/utils";

const TABS = [
  ["guests", "Guests"],
  ["food", "Food"],
  ["songs", "Songs"],
  ["details", "Event details"],
  ["trivia", "Trivia"],
  ["access", "Invitations"],
  ["years", "Years"],
] as const;
type Tab = (typeof TABS)[number][0];

interface HostSearch {
  tab?: Tab;
  year?: number;
}

export const Route = createFileRoute("/_authenticated/host")({
  validateSearch: (search: Record<string, unknown>): HostSearch => {
    const result: HostSearch = {};
    const tab = search["tab"];
    const match = TABS.find(([value]) => value === tab);
    if (match) result.tab = match[0];
    const year = Number(search["year"]);
    if (Number.isInteger(year) && year > 2000) result.year = year;
    return result;
  },
  head: () => ({
    meta: [
      { title: "Host area | Christmas At The Krausses’" },
      { name: "description", content: "Manage RSVPs, food, songs and event details." },
      { property: "og:title", content: "Host area | Christmas At The Krausses’" },
      { property: "og:description", content: "Manage RSVPs, food, songs and event details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HostPage,
});

function HostPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const role = useQuery(hostRoleQuery(user.id));
  const events = useQuery({ ...hostEventsQuery, enabled: role.data === true });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  const header = (
    <header className="border-b">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-4">
        <div className="min-w-0">
          <p className="eyebrow text-gold">Host area</p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/">View invitation</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );

  if (role.isPending || (role.data && events.isPending)) {
    return (
      <div className="relative z-10">
        {header}
        <p role="status" className="p-10 text-center text-muted-foreground">
          Loading…
        </p>
      </div>
    );
  }

  if (role.isError || events.isError) {
    return (
      <div className="relative z-10">
        {header}
        <p role="alert" className="p-10 text-center">
          The host area didn’t load. Please refresh the page.
        </p>
      </div>
    );
  }

  if (!role.data) {
    return (
      <div className="relative z-10">
        {header}
        <main className="mx-auto max-w-xl px-5 py-16 text-center">
          <h1 className="font-display text-4xl">This account doesn’t have host access</h1>
          <p className="mt-3 text-muted-foreground">
            Only the email addresses named as hosts can open this area. If you used a different
            address, sign out and sign in with that one.
          </p>
        </main>
      </div>
    );
  }

  const list = events.data ?? [];
  const event: EventRow | undefined =
    list.find((e) => e.year === search.year) ?? list.find((e) => e.is_active) ?? list.at(-1);
  if (!event) {
    return (
      <div className="relative z-10">
        {header}
        <p className="p-10 text-center">No event found.</p>
      </div>
    );
  }
  const tab: Tab = search.tab ?? "guests";

  return (
    <div className="relative z-10">
      {header}
      <main className="mx-auto max-w-5xl px-5 py-8">
        <h1 className="font-display text-4xl sm:text-5xl">Christmas {event.year}</h1>
        {!event.is_active ? (
          <p className="mt-2 rounded-md border border-gold bg-wine p-3 text-sm">
            You’re viewing a year that guests don’t currently see.
          </p>
        ) : null}
        <nav aria-label="Host sections" className="mt-6 flex gap-2 overflow-x-auto border-b pb-3">
          {TABS.map(([value, label]) => (
            <Link
              key={value}
              to="/host"
              search={{ ...search, tab: value }}
              replace
              aria-current={tab === value ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-md border px-4 py-2.5 text-sm font-medium transition-colors",
                tab === value
                  ? "border-gold bg-primary text-primary-foreground"
                  : "border-transparent hover:bg-accent",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="py-8">
          <HostTabs key={event.id} event={event} events={list} tab={tab} />
        </div>
      </main>
    </div>
  );
}

function HostTabs({ event, events, tab }: { event: EventRow; events: EventRow[]; tab: Tab }) {
  const navigate = Route.useNavigate();
  const data = useQuery(hostEventDataQuery(event.id));

  if (tab === "details") return <HostSettings event={event} />;
  if (tab === "access") return <HostAccess event={event} />;
  if (tab === "years") {
    return (
      <HostYears
        events={events}
        viewing={event}
        onView={(year) => void navigate({ to: "/host", search: { tab: "guests", year } })}
      />
    );
  }

  if (data.isPending) {
    return (
      <p role="status" className="text-center text-muted-foreground">
        Loading…
      </p>
    );
  }
  if (data.isError) {
    return (
      <p role="alert" className="text-center">
        This list didn’t load. Please refresh the page.
      </p>
    );
  }
  const { households, dishes, songs, winner } = data.data;
  if (tab === "food") return <HostFood eventId={event.id} households={households} dishes={dishes} />;
  if (tab === "songs") return <HostSongs eventId={event.id} households={households} songs={songs} />;
  if (tab === "trivia") return <HostTrivia key={winner?.id ?? "none"} event={event} winner={winner} />;
  return <HostGuests event={event} households={households} dishes={dishes} />;
}
